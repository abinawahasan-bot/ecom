import { describe, expect, it, beforeEach } from 'vitest'
import { createFulfillmentStore } from './fulfillment-store'
import { addShipmentEvent, buildTrackingUrl, canTransitionShipmentStatus, createShipment, getShipment, listShipmentEvents, updateShipmentCarrier } from './shipment-service'

const SAMPLE_ADDRESS = {
  name: 'Jane Doe',
  street1: '123 Main St',
  city: 'Springfield',
  region: 'IL',
  postalCode: '62701',
  countryCode: 'US',
}

const SAMPLE_ITEM = {
  productId: 'prod_1',
  variantId: 'var_1',
  name: 'Widget',
  quantity: 2,
  unitPrice: 1000,
  totalPrice: 2000,
}

describe('shipment-service', () => {
  let store: ReturnType<typeof createFulfillmentStore>

  beforeEach(() => {
    store = createFulfillmentStore()
  })

  describe('buildTrackingUrl', () => {
    it('returns UPS URL', () => {
      expect(buildTrackingUrl('ups', '1Z999')).toContain('ups.com')
    })

    it('returns FedEx URL', () => {
      expect(buildTrackingUrl('fedex', '123')).toContain('fedex.com')
    })

    it('returns empty for other', () => {
      expect(buildTrackingUrl('other', 'X')).toBe('')
    })
  })

  describe('canTransitionShipmentStatus', () => {
    it('allows valid transitions', () => {
      expect(canTransitionShipmentStatus('pending', 'picked_up')).toBe(true)
      expect(canTransitionShipmentStatus('in_transit', 'out_for_delivery')).toBe(true)
      expect(canTransitionShipmentStatus('out_for_delivery', 'delivered')).toBe(true)
    })

    it('rejects invalid transitions', () => {
      expect(canTransitionShipmentStatus('delivered', 'in_transit')).toBe(false)
      expect(canTransitionShipmentStatus('pending', 'delivered')).toBe(false)
    })
  })

  describe('createShipment', () => {
    it('creates a shipment with tracking number and URL', () => {
      const r = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 500,
        currency: 'USD',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('pending')
      expect(r.data?.trackingNumber).toMatch(/^UPS/)
      expect(r.data?.trackingUrl).toContain('ups.com')
    })

    it('uses provided trackingNumber', () => {
      const r = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'fedex',
        trackingNumber: 'FX999',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.trackingNumber).toBe('FX999')
    })

    it('rejects missing orderId', () => {
      const r = createShipment(store, {
        orderId: '',
        orderNumber: 'X',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      expect(r.ok).toBe(false)
    })

    it('rejects empty items', () => {
      const r = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [],
        shippingCost: 0,
        currency: 'USD',
      })
      expect(r.ok).toBe(false)
    })

    it('rejects negative shipping cost', () => {
      const r = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: -1,
        currency: 'USD',
      })
      expect(r.ok).toBe(false)
    })
  })

  describe('addShipmentEvent', () => {
    it('progresses shipment through valid states', () => {
      const c = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      const r1 = addShipmentEvent(store, c.data!.id, { status: 'picked_up', description: 'Picked up' })
      expect(r1.ok).toBe(true)
      const r2 = addShipmentEvent(store, c.data!.id, { status: 'in_transit', description: 'In transit', location: 'Memphis' })
      expect(r2.ok).toBe(true)
      const r3 = addShipmentEvent(store, c.data!.id, { status: 'out_for_delivery', description: 'Out for delivery' })
      expect(r3.ok).toBe(true)
      const r4 = addShipmentEvent(store, c.data!.id, { status: 'delivered', description: 'Delivered', signedBy: 'J. Doe' })
      expect(r4.ok).toBe(true)
      const s = getShipment(store, c.data!.id)
      expect(s?.status).toBe('delivered')
      expect(s?.deliveredAt).toBeDefined()
      expect(s?.events.length).toBe(4)
    })

    it('rejects invalid transition', () => {
      const c = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      const r = addShipmentEvent(store, c.data!.id, { status: 'delivered', description: 'skip steps' })
      expect(r.ok).toBe(false)
    })

    it('rejects event on delivered shipment', () => {
      const c = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      addShipmentEvent(store, c.data!.id, { status: 'picked_up', description: 'p' })
      addShipmentEvent(store, c.data!.id, { status: 'in_transit', description: 'i' })
      addShipmentEvent(store, c.data!.id, { status: 'out_for_delivery', description: 'o' })
      addShipmentEvent(store, c.data!.id, { status: 'delivered', description: 'd' })
      const r = addShipmentEvent(store, c.data!.id, { status: 'in_transit', description: 'no' })
      expect(r.ok).toBe(false)
    })

    it('rejects unknown shipment', () => {
      const r = addShipmentEvent(store, 'shp_x', { status: 'picked_up', description: 'x' })
      expect(r.ok).toBe(false)
    })
  })

  describe('listShipmentEvents', () => {
    it('returns events sorted ascending', () => {
      const c = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      addShipmentEvent(store, c.data!.id, { status: 'picked_up', description: 'p', occurredAt: '2025-06-15T12:00:00.000Z' })
      addShipmentEvent(store, c.data!.id, { status: 'in_transit', description: 'i', occurredAt: '2025-06-15T10:00:00.000Z' })
      const s = getShipment(store, c.data!.id)!
      const events = listShipmentEvents(s)
      expect(events[0]?.status).toBe('in_transit')
      expect(events[1]?.status).toBe('picked_up')
    })
  })

  describe('updateShipmentCarrier', () => {
    it('updates tracking number, label URL, and service', () => {
      const c = createShipment(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        carrier: 'ups',
        origin: SAMPLE_ADDRESS,
        destination: SAMPLE_ADDRESS,
        items: [SAMPLE_ITEM],
        shippingCost: 0,
        currency: 'USD',
      })
      const r = updateShipmentCarrier(store, c.data!.id, {
        trackingNumber: 'NEW123',
        carrierService: 'Express',
        labelUrl: 'https://example.com/label.pdf',
        estimatedDeliveryAt: '2025-06-20T00:00:00.000Z',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.trackingNumber).toBe('NEW123')
      expect(r.data?.trackingUrl).toContain('NEW123')
      expect(r.data?.carrierService).toBe('Express')
    })

    it('returns error for unknown shipment', () => {
      const r = updateShipmentCarrier(store, 'shp_x', { trackingNumber: 'X' })
      expect(r.ok).toBe(false)
    })
  })
})
