import { describe, it, expect } from 'vitest'
import {
  buildMidtransSignature,
  constructMidtransNotification,
  simulateMidtransNotification,
  verifyMidtransSignature,
} from './midtrans-callback'
import type { MidtransNotificationPayload } from './midtrans-types'

const SERVER_KEY = 'SB-Mid-server-test'

function buildPayload(overrides: Partial<MidtransNotificationPayload> = {}): MidtransNotificationPayload {
  return {
    transaction_time: '2024-01-01 12:00:00',
    transaction_status: 'settlement',
    transaction_id: 'tx-1',
    status_message: 'Success',
    status_code: '200',
    signature_key: 'placeholder',
    payment_type: 'credit_card',
    order_id: 'ord-1',
    merchant_id: 'M001',
    gross_amount: '1000.00',
    ...overrides,
  }
}

describe('buildMidtransSignature', () => {
  it('produces a 128-char hex string', () => {
    const sig = buildMidtransSignature('ord-1', '200', '1000.00', SERVER_KEY)
    expect(sig).toMatch(/^[a-f0-9]{128}$/)
  })
  it('is deterministic', () => {
    expect(buildMidtransSignature('ord-1', '200', '1000.00', SERVER_KEY)).toBe(buildMidtransSignature('ord-1', '200', '1000.00', SERVER_KEY))
  })
  it('produces different signatures for different inputs', () => {
    expect(buildMidtransSignature('ord-1', '200', '1000.00', SERVER_KEY)).not.toBe(buildMidtransSignature('ord-2', '200', '1000.00', SERVER_KEY))
  })
})

describe('verifyMidtransSignature', () => {
  it('returns true for valid signature', () => {
    const payload = buildPayload()
    const sig = buildMidtransSignature(payload.order_id, payload.status_code, payload.gross_amount, SERVER_KEY)
    expect(verifyMidtransSignature({ ...payload, signature_key: sig }, SERVER_KEY)).toBe(true)
  })
  it('returns false for invalid signature', () => {
    const payload = buildPayload()
    expect(verifyMidtransSignature({ ...payload, signature_key: 'wrong' }, SERVER_KEY)).toBe(false)
  })
  it('returns false for tampered amount', () => {
    const payload = buildPayload()
    const sig = buildMidtransSignature(payload.order_id, payload.status_code, payload.gross_amount, SERVER_KEY)
    expect(verifyMidtransSignature({ ...payload, gross_amount: '999.00', signature_key: sig }, SERVER_KEY)).toBe(false)
  })
})

describe('constructMidtransNotification', () => {
  it('returns parsed payload for valid notification', () => {
    const base = buildPayload()
    const payload = simulateMidtransNotification(base, SERVER_KEY)
    const result = constructMidtransNotification(payload, { serverKey: SERVER_KEY })
    expect(result.order_id).toBe('ord-1')
    expect(result.transaction_status).toBe('settlement')
  })
  it('throws on missing field', () => {
    const partial = { order_id: 'ord-1' }
    expect(() => constructMidtransNotification(partial, { serverKey: SERVER_KEY })).toThrow()
  })
  it('throws on bad signature', () => {
    const base = buildPayload({ signature_key: 'wrong' })
    expect(() => constructMidtransNotification(base, { serverKey: SERVER_KEY })).toThrow()
  })
  it('throws on non-object input', () => {
    expect(() => constructMidtransNotification('not an object', { serverKey: SERVER_KEY })).toThrow()
    expect(() => constructMidtransNotification(null, { serverKey: SERVER_KEY })).toThrow()
  })
})

describe('simulateMidtransNotification', () => {
  it('produces a verifiable payload', () => {
    const base = buildPayload()
    const payload = simulateMidtransNotification(base, SERVER_KEY)
    expect(verifyMidtransSignature(payload, SERVER_KEY)).toBe(true)
  })
})
