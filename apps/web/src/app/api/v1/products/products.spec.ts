import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE } from './[id]/route'

vi.mock('@/lib/products/products-route-store', () => {
  return { getProductsRouteStore: () => (globalThis as { __productsStore__?: unknown }).__productsStore__, setProductsRouteStore: () => undefined, resetProductsRouteStore: () => undefined }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

beforeEach(() => { ;(globalThis as { __productsStore__?: unknown }).__productsStore__ = { products: new Map(), sequence: 0, auditLog: [] } })
afterEach(() => { delete (globalThis as { __productsStore__?: unknown }).__productsStore__ })

describe('products API', () => {
  it('GET returns empty', async () => {
    const res = await GET(makeRequest('http://x/api/v1/products'))
    const j = await res.json()
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
    expect(j.statuses.length).toBe(5)
  })
  it('POST creates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10 } }))
    const j = await res.json()
    expect(res.status).toBe(201)
    expect(j.item.sku).toBe('SKU-1')
  })
  it('POST validates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: '', name: 'A', price: 10 } }))
    expect(res.status).toBe(400)
  })
  it('GET filters', async () => {
    await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10, status: 'active', type: 'physical' } }))
    const r1 = await GET(makeRequest('http://x/api/v1/products?status=active'))
    const j1 = await r1.json(); expect(j1.total).toBe(1)
    const r2 = await GET(makeRequest('http://x/api/v1/products?status=xx'))
    expect(r2.status).toBe(400)
    const r3 = await GET(makeRequest('http://x/api/v1/products?type=physical'))
    const j3 = await r3.json(); expect(j3.total).toBe(1)
    const r4 = await GET(makeRequest('http://x/api/v1/products?type=xx'))
    expect(r4.status).toBe(400)
    const r5 = await GET(makeRequest('http://x/api/v1/products?visibility=visible'))
    const j5 = await r5.json(); expect(j5.total).toBe(1)
    const r6 = await GET(makeRequest('http://x/api/v1/products?visibility=xx'))
    expect(r6.status).toBe(400)
  })
  it('GET /:id 404 / 200', async () => {
    const r1 = await GET_BY_ID(makeRequest('http://x'), { params: { id: 'nope' } })
    expect(r1.status).toBe(404)
    const c = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10 } }))
    const { item: p } = await c.json()
    const r2 = await GET_BY_ID(makeRequest('http://x'), { params: { id: p.id } })
    expect(r2.status).toBe(200)
  })
  it('PATCH state transitions', async () => {
    const c = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10 } }))
    const { item: p } = await c.json()
    for (const action of ['activate', 'archive', 'unpublish', 'activate', 'outOfStock', 'discontinue']) {
      const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action } }), { params: { id: p.id } })
      expect(r.status).toBe(200)
    }
    const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'unknown' } }), { params: { id: p.id } })
    expect(r.status).toBe(500)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'activate' } }), { params: { id: 'nope' } })
    expect(r2.status).toBe(404)
  })
  it('PATCH update / inventory / image / variant', async () => {
    const c = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10 } }))
    const { item: p } = await c.json()
    const r1 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'update', patch: { name: 'B' } } }), { params: { id: p.id } })
    expect(r1.status).toBe(200)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'adjustInventory', delta: 5 } }), { params: { id: p.id } })
    expect(r2.status).toBe(200)
    const r3 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'adjustInventory', delta: 'xx' } }), { params: { id: p.id } })
    expect(r3.status).toBe(500)
    const r4 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'reserve', quantity: 1 } }), { params: { id: p.id } })
    expect(r4.status).toBe(200)
    const r5 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'reserve', quantity: 0 } }), { params: { id: p.id } })
    expect(r5.status).toBe(500)
    const r6 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'addImage', url: 'https://x', altText: 'A' } }), { params: { id: p.id } })
    expect(r6.status).toBe(200)
    const r7 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'addVariant', sku: 'VAR-1', name: 'S', optionValues: { size: 'S' }, price: 9 } }), { params: { id: p.id } })
    expect(r7.status).toBe(200)
  })
  it('DELETE works only for non-active', async () => {
    const c = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-1', name: 'A', price: 10 } }))
    const { item: p } = await c.json()
    const r1 = await DELETE(makeRequest('http://x'), { params: { id: p.id } })
    expect(r1.status).toBe(200)
    const c2 = await POST(makeRequest('http://x/api/v1/products', { method: 'POST', body: { sku: 'SKU-2', name: 'B', price: 10, status: 'active' } }))
    const { item: p2 } = await c2.json()
    const r2 = await DELETE(makeRequest('http://x'), { params: { id: p2.id } })
    expect(r2.status).toBe(409)
  })
})
