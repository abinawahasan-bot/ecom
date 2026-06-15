import { describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, PATCH, DELETE } from './route'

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

function makeRequest(url: string, init: { method?: string; body?: unknown; headers?: Record<string, string> } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = { ...(init.body ? { 'content-type': 'application/json' } : {}), ...(init.headers ?? {}) }
  return new NextRequest(url, { method: init.method ?? 'GET', ...(body ? { body } : {}), ...(Object.keys(headers).length > 0 ? { headers } : {}) })
}

async function createReturn(): Promise<{ returnId: string }> {
  const { POST: postList } = await import('../route')
  const res = await postList(makeRequest('http://localhost/api/v1/fulfillment/returns', {
    method: 'POST',
    body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', primaryReason: 'defective', items: ITEMS, shippingMethod: 'prepaid_label' },
  }) as never)
  return (await res.json()) as { returnId: string }
}

describe('fulfillment/returns/[id] route', () => {
  describe('GET', () => {
    it('returns 404 for unknown', async () => {
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: 'ret_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns return for known id', async () => {
      const { returnId } = await createReturn()
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: returnId }) })
      expect(res.status).toBe(200)
    })
  })

  describe('PATCH', () => {
    it('approves a return', async () => {
      const { returnId } = await createReturn()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'approved' } }) as never, { params: Promise.resolve({ id: returnId }) })
      expect(res.status).toBe(200)
    })

    it('rejects invalid state', async () => {
      const { returnId } = await createReturn()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'completed' } }) as never, { params: Promise.resolve({ id: returnId }) })
      expect(res.status).toBe(409)
    })

    it('rejects unknown status value', async () => {
      const { returnId } = await createReturn()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'mystery' } }) as never, { params: Promise.resolve({ id: returnId }) })
      expect(res.status).toBe(400)
    })

    it('returns 404 for unknown return', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'approved' } }) as never, { params: Promise.resolve({ id: 'ret_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost', { method: 'PATCH', body: '{invalid' })
      const res = await PATCH(req as never, { params: Promise.resolve({ id: 'ret_x' }) })
      expect(res.status).toBe(400)
    })
  })

  describe('DELETE', () => {
    it('cancels a return', async () => {
      const { returnId } = await createReturn()
      const res = await DELETE(makeRequest('http://localhost', { method: 'DELETE', headers: { 'x-cancel-reason': 'changed mind' } }) as never, { params: Promise.resolve({ id: returnId }) })
      expect(res.status).toBe(200)
    })

    it('returns 404 for unknown', async () => {
      const res = await DELETE(makeRequest('http://localhost', { method: 'DELETE' }) as never, { params: Promise.resolve({ id: 'ret_x' }) })
      expect(res.status).toBe(404)
    })
  })
})
