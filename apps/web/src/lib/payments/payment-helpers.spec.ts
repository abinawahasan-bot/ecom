import { describe, it, expect } from 'vitest'
import {
  toSmallestUnit,
  fromSmallestUnit,
  formatPaymentAmount,
  isPaymentFinal,
  isPaymentSucceeded,
  isPaymentFailed,
  isRefundFinal,
  mapStripeStatusToInternal,
  mapMidtransStatusToInternal,
  mapMidtransFraudToInternal,
  hashPayload,
  constantTimeEqual,
  hmacSha256,
  sha256Hex,
  normalizeProviderErrorCode,
  deriveIdempotencyKey,
} from './payment-helpers'

describe('toSmallestUnit', () => {
  it('multiplies by 100 for USD', () => {
    expect(toSmallestUnit(10.5, 'USD')).toBe(1050)
  })
  it('rounds for JPY (zero-decimal)', () => {
    expect(toSmallestUnit(1234, 'JPY')).toBe(1234)
  })
  it('rounds for IDR (zero-decimal)', () => {
    expect(toSmallestUnit(100000.4, 'IDR')).toBe(100000)
  })
  it('throws on NaN', () => {
    expect(() => toSmallestUnit(Number.NaN, 'USD')).toThrow()
  })
  it('throws on negative', () => {
    expect(() => toSmallestUnit(-1, 'USD')).toThrow()
  })
})

describe('fromSmallestUnit', () => {
  it('divides by 100 for USD', () => {
    expect(fromSmallestUnit(1050, 'USD')).toBe(10.5)
  })
  it('returns as-is for JPY', () => {
    expect(fromSmallestUnit(1234, 'JPY')).toBe(1234)
  })
})

describe('formatPaymentAmount', () => {
  it('formats USD with cents', () => {
    expect(formatPaymentAmount(1234.5, 'USD')).toMatch(/1,234\.50/)
  })
  it('formats IDR with no decimals', () => {
    expect(formatPaymentAmount(50000, 'IDR')).not.toMatch(/\./)
  })
})

describe('isPaymentFinal', () => {
  it('returns true for terminal states', () => {
    expect(isPaymentFinal('succeeded')).toBe(true)
    expect(isPaymentFinal('failed')).toBe(true)
    expect(isPaymentFinal('cancelled')).toBe(true)
    expect(isPaymentFinal('expired')).toBe(true)
    expect(isPaymentFinal('refunded')).toBe(true)
    expect(isPaymentFinal('partially_refunded')).toBe(true)
  })
  it('returns false for non-terminal states', () => {
    expect(isPaymentFinal('processing')).toBe(false)
    expect(isPaymentFinal('requires_action')).toBe(false)
  })
})

describe('isPaymentSucceeded / isPaymentFailed', () => {
  it('succeeded states', () => {
    expect(isPaymentSucceeded('succeeded')).toBe(true)
    expect(isPaymentSucceeded('partially_refunded')).toBe(true)
    expect(isPaymentSucceeded('failed')).toBe(false)
  })
  it('failed states', () => {
    expect(isPaymentFailed('failed')).toBe(true)
    expect(isPaymentFailed('cancelled')).toBe(true)
    expect(isPaymentFailed('expired')).toBe(true)
    expect(isPaymentFailed('succeeded')).toBe(false)
  })
})

describe('isRefundFinal', () => {
  it('identifies final states', () => {
    expect(isRefundFinal({ status: 'succeeded' })).toBe(true)
    expect(isRefundFinal({ status: 'failed' })).toBe(true)
    expect(isRefundFinal({ status: 'cancelled' })).toBe(true)
    expect(isRefundFinal({ status: 'pending' })).toBe(false)
  })
})

describe('mapStripeStatusToInternal', () => {
  it('maps terminal states', () => {
    expect(mapStripeStatusToInternal('succeeded')).toBe('succeeded')
    expect(mapStripeStatusToInternal('canceled')).toBe('cancelled')
    expect(mapStripeStatusToInternal('requires_capture')).toBe('processing')
  })
  it('maps non-terminal states', () => {
    expect(mapStripeStatusToInternal('requires_payment_method')).toBe('requires_payment_method')
    expect(mapStripeStatusToInternal('processing')).toBe('processing')
  })
  it('returns failed for unknown', () => {
    expect(mapStripeStatusToInternal('something_weird')).toBe('failed')
  })
})

describe('mapMidtransStatusToInternal', () => {
  it('handles capture and settlement', () => {
    expect(mapMidtransStatusToInternal('capture')).toBe('succeeded')
    expect(mapMidtransStatusToInternal('settlement')).toBe('succeeded')
  })
  it('handles pending and authorize', () => {
    expect(mapMidtransStatusToInternal('pending')).toBe('processing')
    expect(mapMidtransStatusToInternal('authorize')).toBe('processing')
  })
  it('handles failure states', () => {
    expect(mapMidtransStatusToInternal('deny')).toBe('failed')
    expect(mapMidtransStatusToInternal('cancel')).toBe('cancelled')
    expect(mapMidtransStatusToInternal('expire')).toBe('expired')
    expect(mapMidtransStatusToInternal('failure')).toBe('failed')
  })
  it('overrides to failed on fraud deny/challenge', () => {
    expect(mapMidtransStatusToInternal('capture', 'deny')).toBe('failed')
    expect(mapMidtransStatusToInternal('settlement', 'challenge')).toBe('failed')
  })
})

describe('mapMidtransFraudToInternal', () => {
  it('accepts valid statuses', () => {
    expect(mapMidtransFraudToInternal('accept')).toBe('accept')
    expect(mapMidtransFraudToInternal('deny')).toBe('deny')
    expect(mapMidtransFraudToInternal('challenge')).toBe('challenge')
  })
  it('returns unknown for missing or invalid', () => {
    expect(mapMidtransFraudToInternal()).toBe('unknown')
    expect(mapMidtransFraudToInternal('weird')).toBe('unknown')
  })
})

describe('hashPayload', () => {
  it('hashes strings', () => {
    expect(hashPayload('hello')).toMatch(/^[a-f0-9]{64}$/)
  })
  it('hashes buffers', () => {
    expect(hashPayload(Buffer.from('hello'))).toBe(hashPayload('hello'))
  })
  it('produces different hashes for different inputs', () => {
    expect(hashPayload('a')).not.toBe(hashPayload('b'))
  })
})

describe('constantTimeEqual', () => {
  it('returns true for equal strings', () => {
    expect(constantTimeEqual('abc', 'abc')).toBe(true)
  })
  it('returns false for different strings', () => {
    expect(constantTimeEqual('abc', 'abd')).toBe(false)
  })
  it('returns false for different lengths', () => {
    expect(constantTimeEqual('abc', 'abcd')).toBe(false)
  })
})

describe('hmacSha256', () => {
  it('produces a hex string', () => {
    expect(hmacSha256('secret', 'data')).toMatch(/^[a-f0-9]{64}$/)
  })
  it('produces same hash for same input', () => {
    expect(hmacSha256('secret', 'data')).toBe(hmacSha256('secret', 'data'))
  })
  it('produces different hash for different secret', () => {
    expect(hmacSha256('secret1', 'data')).not.toBe(hmacSha256('secret2', 'data'))
  })
})

describe('sha256Hex', () => {
  it('produces a hex string', () => {
    expect(sha256Hex('data')).toMatch(/^[a-f0-9]{64}$/)
  })
})

describe('normalizeProviderErrorCode', () => {
  it('lowercases and strips prefixes', () => {
    expect(normalizeProviderErrorCode('PAYMENT_CARD_DECLINED')).toBe('card_declined')
  })
  it('replaces non-alphanumeric with underscores', () => {
    expect(normalizeProviderErrorCode('some-error code')).toBe('some_error_code')
  })
  it('collapses multiple underscores', () => {
    expect(normalizeProviderErrorCode('a__b___c')).toBe('a_b_c')
  })
  it('trims leading and trailing underscores', () => {
    expect(normalizeProviderErrorCode('_hello_')).toBe('hello')
  })
})

describe('deriveIdempotencyKey', () => {
  it('produces deterministic keys', () => {
    expect(deriveIdempotencyKey('pi', 'ord_1', 1000, 'USD')).toBe(deriveIdempotencyKey('pi', 'ord_1', 1000, 'USD'))
  })
  it('produces different keys for different inputs', () => {
    expect(deriveIdempotencyKey('pi', 'ord_1', 1000, 'USD')).not.toBe(deriveIdempotencyKey('pi', 'ord_2', 1000, 'USD'))
  })
  it('respects attempt', () => {
    expect(deriveIdempotencyKey('pi', 'ord_1', 1000, 'USD', 1)).not.toBe(deriveIdempotencyKey('pi', 'ord_1', 1000, 'USD', 2))
  })
})
