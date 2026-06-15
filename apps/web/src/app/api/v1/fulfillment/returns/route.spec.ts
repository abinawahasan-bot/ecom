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

const ITEMS = [{ productId: 'p', variantId: 'v', name: 'N', quantity: 1, unitPrice: 100, totalPrice: 100, reason: 'defective', condition: 'new_unopened' }]

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

describe('fulfillment/returns route', () => {
  describe('POST', () => {
    it('creates a return and returns 201', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/returns', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', items: ITEMS, shippingMethod: 'prepaid_label' },
      }) as never)
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.rmaNumber).toMatch(/^RMA-/)
    })

    it('returns 400 on missing customerId', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/returns', {
        method: 'POST',
        body: { orderId: 'ord_1', customerEmail: 'a@b.co', primaryReason: 'defective', items: ITEMS, shippingMethod: 'prepaid_label' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing items', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/returns', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', shippingMethod: 'prepaid_label' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost/api/v1/fulfillment/returns', { method: 'POST', body: '{invalid' })
      const res = await POST(req as never)
      expect(res.status).toBe(400)
    })
  })

  describe('GET', () => {
    it('returns list of returns', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/returns') as never)
      expect(res.status).toBe(200)
    })

    it('filters by orderId', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/returns?orderId=ord_x') as never)
      expect(res.status).toBe(200)
    })
  })
})

