import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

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

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

describe('fulfillment/tracking route', () => {
  describe('GET', () => {
    it('returns 400 when orderId is missing', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/tracking') as never)
      expect(res.status).toBe(400)
    })

    it('returns 404 when tracking is missing', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/tracking?orderId=ord_xxx') as never)
      expect(res.status).toBe(404)
    })
  })

  describe('POST', () => {
    it('creates a tracking event and returns 201', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'Order placed' },
      }) as never)
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.event.id).toBeDefined()
      expect(json.event.title).toBe('Order placed')
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost/api/v1/fulfillment/tracking', { method: 'POST', body: '{invalid' })
      const res = await POST(req as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 when type is invalid', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_1', type: 'mystery', status: 'pending', title: 'X' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 when status is invalid', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_1', type: 'order_placed', status: 'mystery', title: 'X' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 when orderId missing', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { type: 'order_placed', status: 'pending', title: 'X' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 when title missing', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_1', type: 'order_placed', status: 'pending' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 409 on invalid state transition', async () => {
      await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_2', type: 'order_placed', status: 'pending', title: 'placed' },
      }) as never)
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/tracking', {
        method: 'POST',
        body: { orderId: 'ord_2', type: 'delivered', status: 'delivered', title: 'delivered' },
      }) as never)
      expect(res.status).toBe(409)
    })
  })
})

