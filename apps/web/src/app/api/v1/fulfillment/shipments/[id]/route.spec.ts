import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH, POST } from './route'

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

function makeRequest(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = { ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) }
  return new NextRequest(url, { method: init.method ?? 'GET', ...(body ? { body } : {}), ...(Object.keys(headers).length > 0 ? { headers } : {}) })
}

async function createShipment(): Promise<{ shipmentId: string }> {
  const { POST: postList } = await import('../route')
  const res = await postList(makeRequest('http://localhost/api/v1/fulfillment/shipments', {
    method: 'POST',
    body: { orderId: 'ord_1', carrier: 'ups', origin: ADDR, destination: ADDR, items: [ITEM], shippingCost: 0, currency: 'USD' },
  }) as never)
  const json = await res.json()
  return json as { shipmentId: string }
}

describe('fulfillment/shipments/[id] route', () => {
  describe('GET', () => {
    it('returns 404 for unknown shipment', async () => {
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: 'shp_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns shipment for known id', async () => {
      const { shipmentId } = await createShipment()
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(200)
    })
  })

  describe('PATCH', () => {
    it('updates tracking number', async () => {
      const { shipmentId } = await createShipment()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { trackingNumber: 'NEW123' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.shipment.trackingNumber).toBe('NEW123')
    })

    it('returns 404 for unknown shipment', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { trackingNumber: 'X' } }) as never, { params: Promise.resolve({ id: 'shp_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost', { method: 'PATCH', body: '{invalid' })
      const res = await PATCH(req as never, { params: Promise.resolve({ id: 'shp_x' }) })
      expect(res.status).toBe(400)
    })
  })

  describe('POST (events)', () => {
    it('adds a valid shipment event', async () => {
      const { shipmentId } = await createShipment()
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { status: 'picked_up', description: 'Picked up' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(201)
    })

    it('returns 400 on missing status', async () => {
      const { shipmentId } = await createShipment()
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { description: 'X' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing description', async () => {
      const { shipmentId } = await createShipment()
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { status: 'picked_up' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid status', async () => {
      const { shipmentId } = await createShipment()
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { status: 'flying', description: 'X' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(400)
    })

    it('returns 404 for unknown shipment', async () => {
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { status: 'picked_up', description: 'X' } }) as never, { params: Promise.resolve({ id: 'shp_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns 409 for invalid transition', async () => {
      const { shipmentId } = await createShipment()
      const res = await POST(makeRequest('http://localhost', { method: 'POST', body: { status: 'delivered', description: 'X' } }) as never, { params: Promise.resolve({ id: shipmentId }) })
      expect(res.status).toBe(409)
    })
  })
})
