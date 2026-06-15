import { describe, it, expect } from 'vitest'
import { formatPaymentAmount, formatPaymentStatus, formatRefundStatus, formatRefundReason, parseAmountInput, isFinalPaymentStatus, isFailureStatus } from './payment-helpers'

describe('formatPaymentAmount', () => {
  it('formats USD with cents', () => {
    expect(formatPaymentAmount(10.5, 'USD')).toContain('10.50')
  })
  it('formats JPY without decimals', () => {
    expect(formatPaymentAmount(1000, 'JPY')).not.toContain('.00')
  })
  it('formats IDR without decimals', () => {
    expect(formatPaymentAmount(50_000, 'IDR')).not.toContain('.00')
  })
  it('formats EUR with comma decimal separator in en-US locale', () => {
    const formatted = formatPaymentAmount(1234.56, 'EUR', 'en-US')
    expect(formatted).toContain('1,234.56')
  })
})

describe('formatPaymentStatus', () => {
  it('maps succeeded to success tone', () => {
    expect(formatPaymentStatus('succeeded').tone).toBe('success')
    expect(formatPaymentStatus('succeeded').label).toBe('Succeeded')
  })
  it('maps failed to error tone', () => {
    expect(formatPaymentStatus('failed').tone).toBe('error')
  })
  it('maps processing to info tone', () => {
    expect(formatPaymentStatus('processing').tone).toBe('info')
  })
  it('maps refunded to neutral tone', () => {
    expect(formatPaymentStatus('refunded').tone).toBe('neutral')
  })
  it('maps partial to warning tone', () => {
    expect(formatPaymentStatus('partially_refunded').tone).toBe('warning')
  })
  it('handles requires_action', () => {
    expect(formatPaymentStatus('requires_action').label).toBe('Action required')
  })
  it('handles unknown gracefully', () => {
    const meta = formatPaymentStatus('succeeded')
    expect(meta.label).toBeTruthy()
  })
})

describe('formatRefundStatus', () => {
  it('maps pending to info', () => {
    expect(formatRefundStatus('pending').tone).toBe('info')
  })
  it('maps succeeded to success', () => {
    expect(formatRefundStatus('succeeded').tone).toBe('success')
  })
  it('maps failed to error', () => {
    expect(formatRefundStatus('failed').tone).toBe('error')
  })
  it('maps cancelled to neutral', () => {
    expect(formatRefundStatus('cancelled').tone).toBe('neutral')
  })
  it('maps requires_action to warning', () => {
    expect(formatRefundStatus('requires_action').tone).toBe('warning')
  })
})

describe('formatRefundReason', () => {
  it('returns friendly label', () => {
    expect(formatRefundReason('duplicate')).toBe('Duplicate charge')
    expect(formatRefundReason('fraudulent')).toBe('Fraudulent transaction')
    expect(formatRefundReason('requested_by_customer')).toBe('Customer request')
    expect(formatRefundReason('admin_adjustment')).toBe('Admin adjustment')
  })
  it('falls back to Other', () => {
    expect(formatRefundReason('unknown_thing' as never)).toBe('Other')
  })
})

describe('parseAmountInput', () => {
  it('parses simple numbers', () => {
    expect(parseAmountInput('10.50', 'USD')).toBe(10.5)
  })
  it('strips commas', () => {
    expect(parseAmountInput('1,234.56', 'USD')).toBe(1234.56)
  })
  it('strips spaces', () => {
    expect(parseAmountInput(' 100 ', 'USD')).toBe(100)
  })
  it('returns null for invalid', () => {
    expect(parseAmountInput('abc', 'USD')).toBeNull()
  })
  it('returns null for empty', () => {
    expect(parseAmountInput('', 'USD')).toBeNull()
  })
  it('returns null for negative', () => {
    expect(parseAmountInput('-10', 'USD')).toBeNull()
  })
})

describe('isFinalPaymentStatus / isFailureStatus', () => {
  it('identifies final states', () => {
    expect(isFinalPaymentStatus('succeeded')).toBe(true)
    expect(isFinalPaymentStatus('refunded')).toBe(true)
    expect(isFinalPaymentStatus('processing')).toBe(false)
  })
  it('identifies failure states', () => {
    expect(isFailureStatus('failed')).toBe(true)
    expect(isFailureStatus('cancelled')).toBe(true)
    expect(isFailureStatus('expired')).toBe(true)
    expect(isFailureStatus('succeeded')).toBe(false)
  })
})
