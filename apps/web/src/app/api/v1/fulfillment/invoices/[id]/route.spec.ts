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

const ADDR = { name: 'A', street1: '1', city: 'C', region: 'R', postalCode: '00000', countryCode: 'US' }
const ITEMS = [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }]

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  return new NextRequest(url, {
    method: init.method ?? 'GET',
    ...(init.body ? { body: JSON.stringify(init.body), headers: { 'content-type': 'application/json' } } : {}),
  })
}

async function createInvoice(status?: string): Promise<{ invoiceId: string; grandTotal: number }> {
  const { POST } = await import('../route')
  const res = await POST(makeRequest('http://localhost/api/v1/fulfillment/invoices', {
    method: 'POST',
    body: { orderId: 'ord_1', customerId: 'c', customerEmail: 'a@b.co', items: ITEMS, currency: 'USD', billingAddress: ADDR, ...(status ? { status } : {}) },
  }) as never)
  const json = (await res.json()) as { invoiceId: string; invoice: { grandTotal: number } }
  return { invoiceId: json.invoiceId, grandTotal: json.invoice.grandTotal }
}

describe('fulfillment/invoices/[id] route', () => {
  describe('GET', () => {
    it('returns 404 for unknown', async () => {
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: 'inv_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns invoice for known id', async () => {
      const { invoiceId } = await createInvoice()
      const res = await GET(makeRequest('http://localhost') as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(200)
    })
  })

  describe('PATCH', () => {
    it('records a payment', async () => {
      const { invoiceId, grandTotal } = await createInvoice('issued')
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { action: 'record_payment', amount: grandTotal } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.invoice.status).toBe('paid')
    })

    it('records a refund', async () => {
      const { invoiceId, grandTotal } = await createInvoice('issued')
      await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { action: 'record_payment', amount: grandTotal } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { action: 'record_refund', amount: grandTotal } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.invoice.status).toBe('refunded')
    })

    it('marks invoice as viewed', async () => {
      const { invoiceId } = await createInvoice('sent')
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { action: 'mark_viewed' } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(200)
      const json = await res.json()
      expect(json.invoice.viewedAt).toBeDefined()
    })

    it('transitions status', async () => {
      const { invoiceId } = await createInvoice()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'issued' } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(200)
    })

    it('returns 400 when neither action nor status', async () => {
      const { invoiceId } = await createInvoice()
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: {} }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(400)
    })

    it('returns 404 for unknown', async () => {
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { action: 'mark_viewed' } }) as never, { params: Promise.resolve({ id: 'inv_x' }) })
      expect(res.status).toBe(404)
    })

    it('returns 409 for invalid status transition', async () => {
      const { invoiceId } = await createInvoice('paid')
      const res = await PATCH(makeRequest('http://localhost', { method: 'PATCH', body: { status: 'draft' } }) as never, { params: Promise.resolve({ id: invoiceId }) })
      expect(res.status).toBe(409)
    })

    it('returns 400 on invalid JSON', async () => {
      const req = new NextRequest('http://localhost', { method: 'PATCH', body: '{invalid' })
      const res = await PATCH(req as never, { params: Promise.resolve({ id: 'inv_x' }) })
      expect(res.status).toBe(400)
    })
  })
})
