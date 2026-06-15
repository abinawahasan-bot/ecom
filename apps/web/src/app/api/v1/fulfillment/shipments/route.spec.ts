import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { POST, GET } from './route'

vi.mock('@/lib/fulfillment/fulfillment-route-store', () => {
  const stableStore = {
    tracking: new Map() as Map<string, unknown>,
    shipments: new Map() as Map<string, unknown>,
    returns: new Map() as Map<string, unknown>,
    refunds: new Map() as Map<string, unknown>,
    invoices: new Map() as Map<string, unknown>,
    rmaSequence: 0,
    refundSequence: 0,
    invoiceSequence: 0,
    events: [] as unknown[],
  }
  return {
    getFulfillmentRouteStore: () => stableStore,
    setFulfillmentRouteStore: () => undefined,
    resetFulfillmentRouteStore: () => undefined,
  }
})

const ADDR = { name: 'A', street1: '1', city: 'C', region: 'R', postalCode: '00000', countryCode: 'US' }
const ITEM = { productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100 }

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

describe('fulfillment/shipments route', () => {
  describe('POST', () => {
    it('creates a shipment and returns 201', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, destination: ADDR, items: [ITEM], shippingCost: 0, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.shipmentId).toBeDefined()
    })

    it('returns 400 on missing carrier', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', origin: ADDR, destination: ADDR, items: [ITEM], shippingCost: 0, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing origin', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', destination: ADDR, items: [ITEM], shippingCost: 0, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing destination', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, items: [ITEM], shippingCost: 0, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on empty items', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, destination: ADDR, items: [], shippingCost: 0, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing shipping cost', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, destination: ADDR, items: [ITEM], currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing currency', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
        method: 'POST',
        body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, destination: ADDR, items: [ITEM], shippingCost: 0 },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost/api/v1/fulfillment/shipments', { method: 'POST', body: '{invalid' })
      const res = await POST(req as never)
      expect(res.status).toBe(400)
    })
  })

  describe('GET', () => {
    it('returns all shipments when no orderId query', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/shipments') as never)
      expect(res.status).toBe(200)
    })

    it('returns filtered shipments by orderId', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/shipments?orderId=ord_x') as never)
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(Array.isArray(json.shipments)).toBe(true)
    })
  })
})

