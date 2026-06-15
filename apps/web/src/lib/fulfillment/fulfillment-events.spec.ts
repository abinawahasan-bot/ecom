import { describe, expect, it } from 'vitest'
import { createShipment } from './shipment-service'
import { createReturn } from './return-service'
import { createRefund } from './refund-service'
import { createInvoice } from './invoice-service'
import { createFulfillmentStore } from './fulfillment-store'
import { deriveTrackingStatusFromShipments, eventFromInvoice, eventFromRefund, eventFromReturn, eventFromShipment, eventFromTracking } from './fulfillment-events'

const ADDRESS = { name: 'A', street1: '1', city: 'C', region: 'R', postalCode: '00000', countryCode: 'US' }
const ITEM = { productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100, reason: 'defective' as const, condition: 'new_unopened' as const }

describe('fulfillment-events', () => {
  it('eventFromTracking returns added event', () => {
    const e = eventFromTracking({ id: 'e1', type: 'shipped', occurredAt: '2025-06-15T00:00:00.000Z' }, 'ord_1')
    expect(e.type).toBe('tracking.event_added')
    if (e.type === 'tracking.event_added') expect(e.eventType).toBe('shipped')
  })

  it('eventFromShipment returns created event by default', () => {
    const store = createFulfillmentStore()
    const r = createShipment(store, { orderId: 'ord_1', orderNumber: 'ORD-001', carrier: 'ups', origin: ADDRESS, destination: ADDRESS, items: [{ productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100 }], shippingCost: 0, currency: 'USD' })
    const e = eventFromShipment(r.data!, true)
    expect(e.type).toBe('shipment.created')
    if (e.type === 'shipment.created') expect(e.carrier).toBe('ups')
  })

  it('eventFromReturn returns created event', () => {
    const store = createFulfillmentStore()
    const r = createReturn(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', items: [ITEM], shippingMethod: 'prepaid_label' })
    const e = eventFromReturn(r.data!, 'created')
    expect(e.type).toBe('return.created')
  })

  it('eventFromReturn returns status_changed event', () => {
    const store = createFulfillmentStore()
    const r = createReturn(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', items: [ITEM], shippingMethod: 'prepaid_label' })
    const e = eventFromReturn(r.data!, 'status_changed', 'requested')
    expect(e.type).toBe('return.status_changed')
    if (e.type === 'return.status_changed') expect(e.from).toBe('requested')
  })

  it('eventFromReturn returns refund_attached event', () => {
    const store = createFulfillmentStore()
    const r = createReturn(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', items: [ITEM], shippingMethod: 'prepaid_label' })
    r.data!.refundId = 'ref_1'
    const e = eventFromReturn(r.data!, 'refund_attached')
    expect(e.type).toBe('return.refund_attached')
    if (e.type === 'return.refund_attached') expect(e.refundId).toBe('ref_1')
  })

  it('eventFromRefund returns created event', () => {
    const store = createFulfillmentStore()
    const r = createRefund(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin' })
    const e = eventFromRefund(r.data!, 'created')
    expect(e.type).toBe('refund.created')
  })

  it('eventFromRefund returns status_changed event', () => {
    const store = createFulfillmentStore()
    const r = createRefund(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin' })
    const e = eventFromRefund(r.data!, 'status_changed', 'pending')
    expect(e.type).toBe('refund.status_changed')
  })

  it('eventFromInvoice returns created event', () => {
    const store = createFulfillmentStore()
    const r = createInvoice(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', items: [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }], currency: 'USD', billingAddress: ADDRESS })
    const e = eventFromInvoice(r.data!, 'created')
    expect(e.type).toBe('invoice.created')
  })

  it('eventFromInvoice returns payment event', () => {
    const store = createFulfillmentStore()
    const r = createInvoice(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', items: [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }], currency: 'USD', billingAddress: ADDRESS, status: 'issued' })
    const e = eventFromInvoice(r.data!, 'payment', { amount: 50 })
    expect(e.type).toBe('invoice.payment_recorded')
    if (e.type === 'invoice.payment_recorded') expect(e.amount).toBe(50)
  })

  it('eventFromInvoice returns refund event', () => {
    const store = createFulfillmentStore()
    const r = createInvoice(store, { orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', items: [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }], currency: 'USD', billingAddress: ADDRESS, status: 'paid' })
    const e = eventFromInvoice(r.data!, 'refund', { amount: 50 })
    expect(e.type).toBe('invoice.refund_recorded')
  })

  it('deriveTrackingStatusFromShipments returns processing for empty', () => {
    expect(deriveTrackingStatusFromShipments([])).toBe('processing')
  })

  it('deriveTrackingStatusFromShipments returns delivered for all delivered', () => {
    const store = createFulfillmentStore()
    const s = createShipment(store, { orderId: 'ord_1', orderNumber: 'ORD-001', carrier: 'ups', origin: ADDRESS, destination: ADDRESS, items: [{ productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100 }], shippingCost: 0, currency: 'USD' })
    s.data!.status = 'delivered'
    expect(deriveTrackingStatusFromShipments([s.data!])).toBe('delivered')
  })

  it('deriveTrackingStatusFromShipments returns in-transit status when shipping', () => {
    const store = createFulfillmentStore()
    const s = createShipment(store, { orderId: 'ord_1', orderNumber: 'ORD-001', carrier: 'ups', origin: ADDRESS, destination: ADDRESS, items: [{ productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100 }], shippingCost: 0, currency: 'USD' })
    s.data!.status = 'in_transit'
    expect(deriveTrackingStatusFromShipments([s.data!])).toBe('shipped')
  })
})
