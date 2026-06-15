import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE } from './[id]/route'

vi.mock('@/lib/orders/orders-route-store', () => {
  return { getOrdersRouteStore: () => (globalThis as { __ordersStore__?: unknown }).__ordersStore__, setOrdersRouteStore: () => undefined, resetOrdersRouteStore: () => undefined }
})

const addr = { fullName: 'A', line1: '1 Main St', city: 'Copenhagen', postalCode: '1100', country: 'DK' }
const item = { id: 'i1', sku: 'SKU-1', name: 'Shirt', quantity: 2, unitPrice: 50, totalPrice: 100, reason: 'purchase' }

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

beforeEach(() => { ;(globalThis as { __ordersStore__?: unknown }).__ordersStore__ = { orders: new Map(), sequence: 0, auditLog: [] } })
afterEach(() => { delete (globalThis as { __ordersStore__?: unknown }).__ordersStore__ })

describe('orders API', () => {
  it('GET returns empty', async () => {
    const res = await GET(makeRequest('http://x/api/v1/orders'))
    const j = await res.json()
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
    expect(j.statuses.length).toBe(9)
  })
  it('POST creates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const j = await res.json()
    expect(res.status).toBe(201)
    expect(j.item.orderNumber).toBe('ORD-000001')
  })
  it('POST validates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: '', customerName: 'A', items: [item], shippingAddress: addr } }))
    expect(res.status).toBe(400)
  })
  it('GET filters', async () => {
    await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const r1 = await GET(makeRequest('http://x/api/v1/orders?status=pending'))
    const j1 = await r1.json(); expect(j1.total).toBe(1)
    const r2 = await GET(makeRequest('http://x/api/v1/orders?status=xx'))
    expect(r2.status).toBe(400)
    const r3 = await GET(makeRequest('http://x/api/v1/orders?payment=unpaid'))
    const j3 = await r3.json(); expect(j3.total).toBe(1)
    const r4 = await GET(makeRequest('http://x/api/v1/orders?payment=xx'))
    expect(r4.status).toBe(400)
    const r5 = await GET(makeRequest('http://x/api/v1/orders?fulfillment=unfulfilled'))
    const j5 = await r5.json(); expect(j5.total).toBe(1)
    const r6 = await GET(makeRequest('http://x/api/v1/orders?fulfillment=xx'))
    expect(r6.status).toBe(400)
    const r7 = await GET(makeRequest('http://x/api/v1/orders?customer=A@B.CO'))
    const j7 = await r7.json(); expect(j7.total).toBe(1)
  })
  it('GET /:id 404 / 200', async () => {
    const r1 = await GET_BY_ID(makeRequest('http://x'), { params: { id: 'nope' } })
    expect(r1.status).toBe(404)
    const c = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const { item: o } = await c.json()
    const r2 = await GET_BY_ID(makeRequest('http://x'), { params: { id: o.id } })
    expect(r2.status).toBe(200)
  })
  it('PATCH state transitions', async () => {
    const c = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const { item: o } = await c.json()
    for (const action of ['confirm', 'process', 'ship', 'deliver']) {
      const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action } }), { params: { id: o.id } })
      expect(r.status).toBe(200)
    }
    const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'unknown' } }), { params: { id: o.id } })
    expect(r.status).toBe(500)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'confirm' } }), { params: { id: 'nope' } })
    expect(r2.status).toBe(404)
  })
  it('PATCH payment / fulfillment / timeline', async () => {
    const c = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const { item: o } = await c.json()
    const r1 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'updatePayment', paymentStatus: 'paid' } }), { params: { id: o.id } })
    expect(r1.status).toBe(200)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'updatePayment', paymentStatus: 'xx' } }), { params: { id: o.id } })
    expect(r2.status).toBe(500)
    const r3 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'updateFulfillment', fulfillmentStatus: 'fulfilled' } }), { params: { id: o.id } })
    expect(r3.status).toBe(200)
    const r4 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'updateFulfillment', fulfillmentStatus: 'xx' } }), { params: { id: o.id } })
    expect(r4.status).toBe(500)
    const r5 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'addTimeline', kind: 'note', description: 'hi', actor: 'admin' } }), { params: { id: o.id } })
    expect(r5.status).toBe(200)
  })
  it('DELETE works only on cancelled', async () => {
    const c = await POST(makeRequest('http://x/api/v1/orders', { method: 'POST', body: { customerEmail: 'a@b.co', customerName: 'A', items: [item], shippingAddress: addr } }))
    const { item: o } = await c.json()
    const r1 = await DELETE(makeRequest('http://x'), { params: { id: o.id } })
    expect(r1.status).toBe(409)
    await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'cancel' } }), { params: { id: o.id } })
    const r2 = await DELETE(makeRequest('http://x'), { params: { id: o.id } })
    expect(r2.status).toBe(200)
  })
})
