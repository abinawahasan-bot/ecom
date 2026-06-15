import { describe, expect, it } from 'vitest'
import { appendAudit, createOrdersStore, getOrderById, getOrderByNumber, listAllOrders, listOrdersByCustomer, listOrdersByPaymentStatus, listOrdersByStatus, nextSequence } from './orders-store'
import type { Order } from './orders-types'

function makeOrder(overrides: Partial<Order> = {}): Order {
  return {
    id: 'o1', orderNumber: 'ORD-000001', customerEmail: 'a@b.co', customerName: 'A',
    status: 'pending', paymentStatus: 'unpaid', fulfillmentStatus: 'unfulfilled',
    currency: 'USD', subtotal: 100, shipping: 0, tax: 0, discount: 0, total: 100,
    items: [], timeline: [], shippingAddress: { fullName: 'A', line1: '1', city: 'C', postalCode: '00000', country: 'US' },
    billingAddress: { fullName: 'A', line1: '1', city: 'C', postalCode: '00000', country: 'US' },
    tags: [], createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('orders-store', () => {
  it('createOrdersStore empty', () => {
    const s = createOrdersStore()
    expect(s.orders.size).toBe(0)
    expect(s.sequence).toBe(0)
  })
  it('sequences', () => {
    const s = createOrdersStore()
    expect(nextSequence(s)).toBe(1)
    expect(nextSequence(s)).toBe(2)
  })
  it('get / list / filter', () => {
    const s = createOrdersStore()
    s.orders.set('o1', makeOrder({ id: 'o1', orderNumber: 'ORD-000001', status: 'pending', customerEmail: 'a@b.co' }))
    s.orders.set('o2', makeOrder({ id: 'o2', orderNumber: 'ORD-000002', status: 'shipped', customerEmail: 'a@b.co' }))
    s.orders.set('o3', makeOrder({ id: 'o3', orderNumber: 'ORD-000003', status: 'delivered', customerEmail: 'c@d.co' }))
    expect(getOrderById(s, 'o1')?.orderNumber).toBe('ORD-000001')
    expect(getOrderById(s, 'nope')).toBeUndefined()
    expect(getOrderByNumber(s, 'ORD-000002')?.id).toBe('o2')
    expect(getOrderByNumber(s, 'nope')).toBeUndefined()
    expect(listAllOrders(s).length).toBe(3)
    expect(listOrdersByStatus(s, 'pending').length).toBe(1)
    expect(listOrdersByCustomer(s, 'A@B.CO').length).toBe(2)
    expect(listOrdersByPaymentStatus(s, 'unpaid').length).toBe(3)
  })
  it('appendAudit', () => {
    const s = createOrdersStore()
    appendAudit(s, 'x', { y: 1 })
    expect(s.auditLog.length).toBe(1)
  })
})
