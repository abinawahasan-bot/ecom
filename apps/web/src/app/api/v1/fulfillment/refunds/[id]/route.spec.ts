import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH } from './route'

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

async function createRefund(): Promise<{ refundId: string }> {
  const { POST } = await import('../route')
  const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/refunds', {
    method: 'POST',
    body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'goodwill', issuedBy: 'admin' },
  }) as never)
  return (await res.json()) as { refundId: string }
}

describe('fulfillment/refunds/[id] route', () => {
  describe('GET', () => {
    it('returns 404 for unknown', async () => {
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: 'ref_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns refund for known id', async () => {
      const { refundId } = await createRefund()
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: refundId }) })
      expect(res.status).toBe(200)
    })
  })

  describe('PATCH', () => {
    it('transitions refund status', async () => {
      const { refundId } = await createRefund()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'processing' } }) as never, { params: Promise.resolve({ id: refundId }) })
      expect(res.status).toBe(200)
    })

    it('returns 400 on missing status', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: {} }) as never, { params: Promise.resolve({ id: 'ref_x' }) })
      expect(res.status).toBe(400)
    })

    it('returns 400 on invalid status value', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'mystery' } }) as never, { params: Promise.resolve({ id: 'ref_x' }) })
      expect(res.status).toBe(400)
    })

    it('returns 404 for unknown refund', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'processing' } }) as never, { params: Promise.resolve({ id: 'ref_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns 409 for invalid transition', async () => {
      const { refundId } = await createRefund()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'succeeded' } }) as never, { params: Promise.resolve({ id: refundId }) })
      expect(res.status).toBe(409)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost', { method: 'PATCH', body: '{invalid' })
      const res = await PATCH(req as never, { params: Promise.resolve({ id: 'ref_x' }) })
      expect(res.status).toBe(400)
    })
  })
})
