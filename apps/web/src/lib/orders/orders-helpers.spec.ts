import { describe, expect, it } from 'vitest'
import { fulfillmentTone, formatCurrency, formatDate, formatDateTime, formatFulfillmentStatus, formatPaymentStatus, formatStatus, generateId, generatePaddedCode, isValidFulfillmentStatus, isValidItemReason, isValidPaymentStatus, isValidStatus, isValidTimelineKind, nowIso, paymentTone, statusTone, truncate } from './orders-helpers'

describe('orders-helpers: generators', () => {
  it('ids and codes', () => {
    expect(generateId('ord').startsWith('ord_')).toBe(true)
    expect(generatePaddedCode('ORD', 7)).toBe('ORD-000007')
    expect(nowIso()).toMatch(/^\d{4}-\d{2}-\d{2}T/)
  })
})
describe('orders-helpers: validators', () => {
  it('status / payment / fulfillment / reason / kind', () => {
    expect(isValidStatus('confirmed')).toBe(true)
    expect(isValidStatus('xx')).toBe(false)
    expect(isValidPaymentStatus('paid')).toBe(true)
    expect(isValidPaymentStatus('xx')).toBe(false)
    expect(isValidFulfillmentStatus('fulfilled')).toBe(true)
    expect(isValidFulfillmentStatus('xx')).toBe(false)
    expect(isValidItemReason('gift')).toBe(true)
    expect(isValidItemReason('xx')).toBe(false)
    expect(isValidTimelineKind('shipped')).toBe(true)
    expect(isValidTimelineKind('xx')).toBe(false)
  })
})
describe('orders-helpers: formatters', () => {
  it('format', () => {
    expect(formatStatus('delivered')).toBe('Delivered')
    expect(formatPaymentStatus('partially_refunded')).toBe('Partially Refunded')
    expect(formatPaymentStatus('paid')).toBe('Paid')
    expect(formatFulfillmentStatus('partially_fulfilled')).toBe('Partially Fulfilled')
  })
  it('tones', () => {
    expect(statusTone('delivered')).toBe('success')
    expect(statusTone('cancelled')).toBe('danger')
    expect(statusTone('pending')).toBe('warning')
    expect(paymentTone('paid')).toBe('success')
    expect(paymentTone('failed')).toBe('danger')
    expect(fulfillmentTone('fulfilled')).toBe('success')
    expect(fulfillmentTone('returned')).toBe('danger')
  })
  it('currency / date / truncate', () => {
    expect(formatCurrency(150.5)).toBe('$150.50')
    expect(formatCurrency(150, 'EUR')).toBe('€150.00')
    expect(formatDate(undefined)).toBe('—')
    expect(formatDateTime(undefined)).toBe('—')
    expect(truncate('short', 10)).toBe('short')
    expect(truncate('a long sentence', 5).length).toBe(5)
  })
})
