import { describe, expect, it } from 'vitest'
import { addTimelineEvent, cancelOrder, confirmOrder, createOrder, deleteOrder, deliverOrder, getOrderStats, processOrder, refundOrder, returnOrder, shipOrder, updateFulfillmentStatus, updatePaymentStatus } from './orders-service'
import { createOrdersStore } from './orders-store'
import type { OrderAddress, OrderItem } from './orders-types'

const addr: OrderAddress = { fullName: 'A', line1: '1 Main St', city: 'Copenhagen', postalCode: '1100', country: 'DK' }
const item = (overrides: Partial<OrderItem> = {}): OrderItem => ({ id: 'i1', sku: 'SKU-1', name: 'Shirt', quantity: 2, unitPrice: 50, totalPrice: 100, reason: 'purchase', ...overrides })

describe('orders-service: create / update', () => {
  it('createOrder validates and creates', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'Alice', items: [item()], shippingAddress: addr })
    expect(o.orderNumber).toBe('ORD-000001')
    expect(o.status).toBe('pending')
    expect(o.total).toBe(100)
    expect(o.timeline.length).toBe(1)
  })
  it('createOrder rejects invalid', () => {
    const s = createOrdersStore()
    expect(() => createOrder(s, { customerEmail: '', customerName: 'A', items: [item()], shippingAddress: addr })).toThrow(/email/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: '', items: [item()], shippingAddress: addr })).toThrow(/name/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [], shippingAddress: addr })).toThrow(/item/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: Array.from({ length: 110 }, () => item()), shippingAddress: addr })).toThrow(/too many/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ quantity: 0 })], shippingAddress: addr })).toThrow(/quantity/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ unitPrice: -1 })], shippingAddress: addr })).toThrow(/unit price/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ totalPrice: -1 })], shippingAddress: addr })).toThrow(/total price/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ reason: 'xx' as 'purchase' })], shippingAddress: addr })).toThrow(/reason/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: { ...addr, line1: '' } })).toThrow(/line1/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: { ...addr, fullName: '' } })).toThrow(/fullName/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: { ...addr, city: '' } })).toThrow(/city/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: { ...addr, postalCode: '' } })).toThrow(/postalCode/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: { ...addr, country: '' } })).toThrow(/country/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr, notes: 'x'.repeat(3000) })).toThrow(/notes/i)
    expect(() => createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr, tags: Array.from({ length: 30 }) })).toThrow(/tags/i)
  })
  it('createOrder uses shipping as billing when not provided', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    expect(o.billingAddress.line1).toBe(addr.line1)
  })
})

describe('orders-service: state transitions', () => {
  it('confirm / process / ship / deliver', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    expect(confirmOrder(s, o.id).status).toBe('confirmed')
    expect(processOrder(s, o.id).status).toBe('processing')
    const shipped = shipOrder(s, o.id)
    expect(shipped.status).toBe('shipped')
    expect(shipped.shippedAt).toBeDefined()
    const delivered = deliverOrder(s, o.id)
    expect(delivered.status).toBe('delivered')
    expect(delivered.deliveredAt).toBeDefined()
  })
  it('cancel / refund / return', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    cancelOrder(s, o.id)
    expect(() => confirmOrder(s, o.id)).toThrow(/transition/i)
    const o2 = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    confirmOrder(s, o2.id); processOrder(s, o2.id); shipOrder(s, o2.id); deliverOrder(s, o2.id); returnOrder(s, o2.id)
    refundOrder(s, o2.id)
  })
  it('transition 404 / invalid status', () => {
    const s = createOrdersStore()
    expect(() => confirmOrder(s, 'nope')).toThrow(/not found/i)
    expect(() => shipOrder(s, 'nope')).toThrow(/not found/i)
  })
})

describe('orders-service: payment / fulfillment / timeline', () => {
  it('updatePaymentStatus validates and rejects closed orders', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    expect(updatePaymentStatus(s, o.id, 'paid').paymentStatus).toBe('paid')
    expect(() => updatePaymentStatus(s, o.id, 'xx' as 'paid')).toThrow(/payment/i)
    expect(() => updatePaymentStatus(s, 'nope', 'paid')).toThrow(/not found/i)
    cancelOrder(s, o.id)
    expect(() => updatePaymentStatus(s, o.id, 'paid')).toThrow(/closed/i)
  })
  it('updateFulfillmentStatus validates', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    expect(updateFulfillmentStatus(s, o.id, 'fulfilled').fulfillmentStatus).toBe('fulfilled')
    expect(() => updateFulfillmentStatus(s, o.id, 'xx' as 'fulfilled')).toThrow(/fulfillment/i)
    expect(() => updateFulfillmentStatus(s, 'nope', 'fulfilled')).toThrow(/not found/i)
  })
  it('addTimelineEvent appends and trims at max', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    addTimelineEvent(s, o.id, 'note', 'Hello', 'admin')
    expect(o.timeline.length + 1).toBeLessThanOrEqual(201)
    expect(() => addTimelineEvent(s, o.id, 'note', '', 'admin')).toThrow(/description/i)
    expect(() => addTimelineEvent(s, o.id, 'xx' as 'note', 'Hello', 'admin')).toThrow(/kind/i)
  })
})

describe('orders-service: delete and stats', () => {
  it('deleteOrder only for cancelled/refunded', () => {
    const s = createOrdersStore()
    const o = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item()], shippingAddress: addr })
    expect(() => deleteOrder(s, o.id)).toThrow(/cancelled/i)
    cancelOrder(s, o.id)
    deleteOrder(s, o.id)
    expect(s.orders.size).toBe(0)
  })
  it('getOrderStats aggregates', () => {
    const s = createOrdersStore()
    const a = createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ totalPrice: 200 })], shippingAddress: addr })
    createOrder(s, { customerEmail: 'a@b.co', customerName: 'A', items: [item({ totalPrice: 50 })], shippingAddress: addr })
    updatePaymentStatus(s, a.id, 'paid')
    const stats = getOrderStats(s)
    expect(stats.totalOrders).toBe(2)
    expect(stats.totalRevenue).toBe(200)
    expect(stats.byStatus['pending']).toBe(2)
  })
})
