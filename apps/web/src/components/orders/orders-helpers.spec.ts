import { describe, expect, it } from 'vitest'
import { buildOrderActions, buildOrderSummary, toOrderItemView, toOrderView, toTimelineEventView } from './orders-types'
import { buildOrder, buildOrderStore } from './orders-test-fixtures'

describe('orders-types and helpers', () => {
  it('toOrderItemView formats', () => {
    const v = toOrderItemView({ id: 'i1', sku: 'SKU', name: 'Shirt', quantity: 2, unitPrice: 50, totalPrice: 100, reason: 'gift' })
    expect(v.formattedUnitPrice).toBe('$50.00')
    expect(v.formattedTotalPrice).toBe('$100.00')
    expect(v.reasonLabel).toBe('Gift')
  })

  it('toTimelineEventView formats', () => {
    const v = toTimelineEventView({ id: 't1', kind: 'note', description: 'hello', actor: 'admin', occurredAt: '2025-01-01T10:00:00.000Z' })
    expect(v.kindLabel).toBe('Note')
    expect(v.formattedAt.length).toBeGreaterThan(0)
  })

  it('toOrderView aggregates', () => {
    const o = buildOrder({ items: [{ id: 'i1', sku: 'S', name: 'N', quantity: 3, unitPrice: 10, totalPrice: 30, reason: 'purchase' }] })
    const v = toOrderView(o)
    expect(v.itemCount).toBe(3)
    expect(v.statusTone).toBe('warning')
    expect(v.paymentTone).toBe('warning')
    expect(v.fulfillmentTone).toBe('warning')
    expect(v.itemViews.length).toBe(1)
    expect(v.timelineViews.length).toBe(1)
  })

  it('toOrderView status tones', () => {
    expect(toOrderView(buildOrder({ status: 'delivered' })).statusTone).toBe('success')
    expect(toOrderView(buildOrder({ status: 'cancelled' })).statusTone).toBe('danger')
    expect(toOrderView(buildOrder({ status: 'shipped' })).statusTone).toBe('info')
  })

  it('toOrderView payment / fulfillment tones', () => {
    expect(toOrderView(buildOrder({ paymentStatus: 'paid' })).paymentTone).toBe('success')
    expect(toOrderView(buildOrder({ paymentStatus: 'failed' })).paymentTone).toBe('danger')
    expect(toOrderView(buildOrder({ fulfillmentStatus: 'fulfilled' })).fulfillmentTone).toBe('success')
    expect(toOrderView(buildOrder({ fulfillmentStatus: 'returned' })).fulfillmentTone).toBe('danger')
  })

  it('buildOrderSummary', () => {
    const a = buildOrderSummary({ totalOrders: 2, totalRevenue: 200, byStatus: { pending: 2 }, byPayment: { paid: 0, unpaid: 2 } })
    expect(a.totalOrders).toBe(2)
    expect(a.avgOrderValue).toBe(100)
    expect(a.formattedAov).toBe('$100.00')
    expect(a.tone).toBe('success')
  })

  it('buildOrderSummary empty', () => {
    const a = buildOrderSummary({ totalOrders: 0, totalRevenue: 0, byStatus: {}, byPayment: {} })
    expect(a.avgOrderValue).toBe(0)
    expect(a.tone).toBe('neutral')
  })

  it('buildOrderActions per status', () => {
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'pending' }))).map((a) => a.key)).toEqual(['confirm', 'cancel'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'confirmed' }))).map((a) => a.key)).toEqual(['process', 'cancel'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'processing' }))).map((a) => a.key)).toEqual(['ship', 'refund'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'shipped' }))).map((a) => a.key)).toEqual(['deliver'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'delivered' }))).map((a) => a.key)).toEqual(['return'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'returned' }))).map((a) => a.key)).toEqual(['refund'])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'cancelled' })))).toEqual([])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'refunded' })))).toEqual([])
    expect(buildOrderActions(toOrderView(buildOrder({ status: 'cart' })))).toEqual([])
  })

  it('buildOrderStore', () => {
    const s = buildOrderStore()
    expect(s.orders.size).toBe(0)
  })
})
