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

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

describe('fulfillment/refunds route', () => {
  describe('POST', () => {
    it('creates a refund', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/refunds', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'goodwill', issuedBy: 'admin' },
      }) as never)
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.refundNumber).toMatch(/^REF-/)
    })

    it('returns 400 on missing amount', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/refunds', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', currency: 'USD', method: 'store_credit', reason: 'goodwill', issuedBy: 'admin' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing issuedBy', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/refunds', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'goodwill' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost/api/v1/fulfillment/refunds', { method: 'POST', body: '{invalid' })
      const res = await POST(req as never)
      expect(res.status).toBe(400)
    })
  })

  describe('GET', () => {
    it('returns list', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/refunds') as never)
      expect(res.status).toBe(200)
    })

    it('filters by orderId', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/refunds?orderId=ord_x') as never)
      expect(res.status).toBe(200)
    })
  })
})

