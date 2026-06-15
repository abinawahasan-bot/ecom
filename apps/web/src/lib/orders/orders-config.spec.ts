import { describe, expect, it } from 'vitest'
import { ORDERS_CONFIG } from './orders-config'

describe('ORDERS_CONFIG', () => {
  it('exposes enums', () => {
    expect(ORDERS_CONFIG.statuses.length).toBe(9)
    expect(ORDERS_CONFIG.paymentStatuses.length).toBe(6)
    expect(ORDERS_CONFIG.fulfillmentStatuses.length).toBe(4)
    expect(ORDERS_CONFIG.itemReasons.length).toBe(5)
    expect(ORDERS_CONFIG.timelineKinds.length).toBe(12)
  })
  it('validators', () => {
    expect(ORDERS_CONFIG.isValidStatus('delivered')).toBe(true)
    expect(ORDERS_CONFIG.isValidStatus('xx')).toBe(false)
    expect(ORDERS_CONFIG.isValidPaymentStatus('paid')).toBe(true)
    expect(ORDERS_CONFIG.isValidPaymentStatus('xx')).toBe(false)
    expect(ORDERS_CONFIG.isValidFulfillmentStatus('fulfilled')).toBe(true)
    expect(ORDERS_CONFIG.isValidFulfillmentStatus('xx')).toBe(false)
    expect(ORDERS_CONFIG.isValidItemReason('gift')).toBe(true)
    expect(ORDERS_CONFIG.isValidItemReason('xx')).toBe(false)
    expect(ORDERS_CONFIG.isValidTimelineKind('shipped')).toBe(true)
    expect(ORDERS_CONFIG.isValidTimelineKind('xx')).toBe(false)
  })
})
