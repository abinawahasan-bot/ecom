import { describe, it, expect } from 'vitest'
import { createHmac } from 'node:crypto'
import {
  parseStripeSignatureHeader,
  verifyStripeSignature,
  constructStripeEvent,
  mapStripeEventTypeToInternal,
  safeHexEqual,
} from './stripe-webhook'
import type { StripeEvent } from './stripe-types'

function makeSignature(secret: string, timestamp: number, body: string): string {
  const sig = createHmac('sha256', secret).update(`${timestamp}.${body}`, 'utf8').digest('hex')
  return `t=${timestamp},v1=${sig}`
}

describe('parseStripeSignatureHeader', () => {
  it('parses valid header', () => {
    const parsed = parseStripeSignatureHeader('t=123,v1=abc,v1=def')
    expect(parsed).not.toBeNull()
    expect(parsed?.timestamp).toBe(123)
    expect(parsed?.signatures).toEqual(['abc', 'def'])
  })
  it('returns null for empty header', () => {
    expect(parseStripeSignatureHeader(null)).toBeNull()
    expect(parseStripeSignatureHeader(undefined)).toBeNull()
    expect(parseStripeSignatureHeader('')).toBeNull()
  })
  it('returns null for missing timestamp', () => {
    expect(parseStripeSignatureHeader('v1=abc')).toBeNull()
  })
  it('returns null for missing v1', () => {
    expect(parseStripeSignatureHeader('t=123')).toBeNull()
  })
})

describe('verifyStripeSignature', () => {
  const secret = 'whsec_test_123'
  const ts = 1_700_000_000
  const body = '{"id":"evt_1","type":"payment_intent.succeeded"}'

  it('returns true for valid signature', () => {
    const sig = makeSignature(secret, ts, body)
    expect(verifyStripeSignature(body, sig, secret, 300, ts)).toBe(true)
  })
  it('returns false for tampered body', () => {
    const sig = makeSignature(secret, ts, body)
    expect(verifyStripeSignature(body + 'x', sig, secret, 300, ts)).toBe(false)
  })
  it('returns false for wrong secret', () => {
    const sig = makeSignature(secret, ts, body)
    expect(verifyStripeSignature(body, sig, 'wrong_secret', 300, ts)).toBe(false)
  })
  it('returns false for stale timestamp', () => {
    const sig = makeSignature(secret, ts, body)
    expect(verifyStripeSignature(body, sig, secret, 300, ts + 1000)).toBe(false)
  })
  it('returns false for missing header', () => {
    expect(verifyStripeSignature(body, null, secret)).toBe(false)
  })
})

describe('constructStripeEvent', () => {
  const secret = 'whsec_test_xyz'
  const ts = 1_700_000_000
  const baseEvent: StripeEvent = {
    id: 'evt_abc',
    object: 'event',
    api_version: '2024-06-20',
    created: ts,
    data: { object: { id: 'pi_1', amount: 1000, currency: 'usd', status: 'succeeded', capture_method: 'automatic', confirmation_method: 'automatic', created: ts, livemode: false, metadata: {} } as never },
    livemode: false,
    pending_webhooks: 1,
    request: { id: 'req_1' },
    type: 'payment_intent.succeeded',
  }

  it('returns parsed event for valid signature', () => {
    const body = JSON.stringify(baseEvent)
    const sig = makeSignature(secret, ts, body)
    const event = constructStripeEvent(body, sig, { secret, currentTimestamp: ts })
    expect(event.id).toBe('evt_abc')
    expect(event.type).toBe('payment_intent.succeeded')
  })
  it('throws on invalid signature', () => {
    expect(() => constructStripeEvent('{}', 't=1,v1=bad', { secret, currentTimestamp: ts })).toThrow()
  })
  it('throws on missing secret', () => {
    expect(() => constructStripeEvent('{}', 't=1,v1=abc', { secret: '', currentTimestamp: ts })).toThrow()
  })
  it('throws on invalid JSON', () => {
    const sig = makeSignature(secret, ts, 'not json')
    expect(() => constructStripeEvent('not json', sig, { secret, currentTimestamp: ts })).toThrow()
  })
})

describe('mapStripeEventTypeToInternal', () => {
  it('maps payment_intent.succeeded', () => {
    expect(mapStripeEventTypeToInternal('payment_intent.succeeded')).toEqual({ domainEvent: 'payment.succeeded', status: 'success' })
  })
  it('maps payment_intent.payment_failed', () => {
    expect(mapStripeEventTypeToInternal('payment_intent.payment_failed').domainEvent).toBe('payment.failed')
  })
  it('maps payment_intent.canceled', () => {
    expect(mapStripeEventTypeToInternal('payment_intent.canceled').domainEvent).toBe('payment.cancelled')
  })
  it('maps processing events', () => {
    expect(mapStripeEventTypeToInternal('payment_intent.processing').domainEvent).toBe('payment.processing')
  })
  it('maps refund events', () => {
    expect(mapStripeEventTypeToInternal('refund.updated').domainEvent).toBe('refund.succeeded')
    expect(mapStripeEventTypeToInternal('refund.failed').domainEvent).toBe('refund.failed')
  })
  it('returns unknown for unmapped', () => {
    expect(mapStripeEventTypeToInternal('customer.subscription.created').domainEvent).toBe('unknown')
  })
})

describe('safeHexEqual', () => {
  it('returns true for equal', () => {
    expect(safeHexEqual('abc', 'abc')).toBe(true)
  })
  it('returns false for unequal', () => {
    expect(safeHexEqual('abc', 'abd')).toBe(false)
  })
})
