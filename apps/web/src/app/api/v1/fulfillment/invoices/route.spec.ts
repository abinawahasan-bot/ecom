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
const ITEMS = [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }]

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

describe('fulfillment/invoices route', () => {
  describe('POST', () => {
    it('creates an invoice', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/invoices', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', items: ITEMS, currency: 'USD', billingAddress: ADDR },
      }) as never)
      expect(res.status).toBe(201)
      const json = await res.json()
      expect(json.invoiceNumber).toMatch(/^INV-/)
    })

    it('returns 400 on missing items', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/invoices', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', currency: 'USD', billingAddress: ADDR },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on missing billing address', async () => {
      const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/invoices', {
        method: 'POST',
        body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', items: ITEMS, currency: 'USD' },
      }) as never)
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost/api/v1/fulfillment/invoices', { method: 'POST', body: '{invalid' })
      const res = await POST(req as never)
      expect(res.status).toBe(400)
    })
  })

  describe('GET', () => {
    it('returns list', async () => {
      const res = await GET(makeRequest('http://localhost/api/v1/fulfillment/invoices') as never)
      expect(res.status).toBe(200)
    })
  })
})

