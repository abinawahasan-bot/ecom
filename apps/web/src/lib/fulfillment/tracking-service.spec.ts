import { describe, expect, it, beforeEach } from 'vitest'
import { createFulfillmentStore } from './fulfillment-store'
import { addTrackingEvent, canTransitionTrackingStatus, getOrderTracking, listTrackingEvents, setTrackingMeta } from './tracking-service'

describe('tracking-service', () => {
  let store: ReturnType<typeof createFulfillmentStore>

  beforeEach(() => {
    store = createFulfillmentStore()
  })

  describe('canTransitionTrackingStatus', () => {
    it('allows same state', () => {
      expect(canTransitionTrackingStatus('pending', 'pending')).toBe(true)
    })

    it('allows valid transitions', () => {
      expect(canTransitionTrackingStatus('pending', 'confirmed')).toBe(true)
      expect(canTransitionTrackingStatus('confirmed', 'processing')).toBe(true)
      expect(canTransitionTrackingStatus('shipped', 'delivered')).toBe(true)
    })

    it('rejects invalid transitions', () => {
      expect(canTransitionTrackingStatus('pending', 'delivered')).toBe(false)
      expect(canTransitionTrackingStatus('cancelled', 'delivered')).toBe(false)
    })
  })

  describe('addTrackingEvent', () => {
    it('creates initial tracking and adds event', () => {
      const result = addTrackingEvent(store, {
        orderId: 'ord_1',
        type: 'order_placed',
        status: 'pending',
        title: 'Order placed',
      })
      expect(result.ok).toBe(true)
      const t = getOrderTracking(store, 'ord_1')
      expect(t).not.toBeNull()
      expect(t?.status).toBe('pending')
      expect(t?.events.length).toBe(1)
    })

    it('rejects unknown orderId', () => {
      const r = addTrackingEvent(store, { orderId: '', type: 'order_placed', status: 'pending', title: 'X' })
      expect(r.ok).toBe(false)
    })

    it('rejects missing title', () => {
      const r = addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: '' })
      expect(r.ok).toBe(false)
    })

    it('rejects invalid state transition', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed' })
      const r = addTrackingEvent(store, { orderId: 'ord_1', type: 'delivered', status: 'delivered', title: 'delivered' })
      expect(r.ok).toBe(false)
    })

    it('appends events to existing tracking', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_confirmed', status: 'confirmed', title: 'confirmed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'preparing', status: 'processing', title: 'preparing' })
      const t = getOrderTracking(store, 'ord_1')
      expect(t?.events.length).toBe(3)
      expect(t?.status).toBe('processing')
    })

    it('sets deliveredAt when status is delivered', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_confirmed', status: 'confirmed', title: 'confirmed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'preparing', status: 'processing', title: 'preparing' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'shipped', status: 'shipped', title: 'shipped' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'delivered', status: 'delivered', title: 'delivered', occurredAt: '2025-06-15T12:00:00.000Z' })
      const t = getOrderTracking(store, 'ord_1')
      expect(t?.deliveredAt).toBe('2025-06-15T12:00:00.000Z')
    })
  })

  describe('listTrackingEvents', () => {
    it('returns events sorted ascending by occurredAt', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed', occurredAt: '2025-06-15T12:00:00.000Z' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_confirmed', status: 'confirmed', title: 'confirmed', occurredAt: '2025-06-15T10:00:00.000Z' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'preparing', status: 'processing', title: 'preparing', occurredAt: '2025-06-15T11:00:00.000Z' })
      const t = getOrderTracking(store, 'ord_1')
      const events = listTrackingEvents(t!)
      expect(events[0]?.title).toBe('confirmed')
      expect(events[2]?.title).toBe('placed')
    })
  })

  describe('setTrackingMeta', () => {
    it('updates tracking metadata', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed' })
      const updated = setTrackingMeta(store, 'ord_1', { carrier: 'ups', trackingNumber: 'UPS123', estimatedDelivery: '2025-07-01T00:00:00.000Z', currentLocation: 'JFK' })
      expect(updated?.carrier).toBe('ups')
      expect(updated?.trackingNumber).toBe('UPS123')
      expect(updated?.estimatedDelivery).toBe('2025-07-01T00:00:00.000Z')
      expect(updated?.currentLocation).toBe('JFK')
    })

    it('returns null for non-existent order', () => {
      expect(setTrackingMeta(store, 'missing', { carrier: 'ups' })).toBeNull()
    })
  })
})
