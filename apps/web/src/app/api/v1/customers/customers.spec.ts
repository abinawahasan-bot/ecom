import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE } from './[id]/route'

vi.mock('@/lib/customers/customers-route-store', () => {
  return { getCustomersRouteStore: () => (globalThis as { __customersStore__?: unknown }).__customersStore__, setCustomersRouteStore: () => undefined, resetCustomersRouteStore: () => undefined }
})



function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

beforeEach(() => { ;(globalThis as { __customersStore__?: unknown }).__customersStore__ = { customers: new Map(), sequence: 0, auditLog: [] } })
afterEach(() => { delete (globalThis as { __customersStore__?: unknown }).__customersStore__ })

describe('customers API', () => {
  it('GET returns empty', async () => {
    const res = await GET(makeRequest('http://x/api/v1/customers'))
    const j = await res.json()
    if (res.status !== 200) console.log('ERR', j)
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
    expect(j.statuses.length).toBe(4)
  })
  it('POST creates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B' } }))
    const j = await res.json()
    expect(res.status).toBe(201)
    expect(j.item.email).toBe('a@b.co')
  })
  it('POST validates', async () => {
    const res = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: '', firstName: 'A', lastName: 'B' } }))
    expect(res.status).toBe(400)
  })
  it('GET filters', async () => {
    await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B', status: 'active' } }))
    const r1 = await GET(makeRequest('http://x/api/v1/customers?status=active'))
    const j1 = await r1.json(); expect(j1.total).toBe(1)
    const r2 = await GET(makeRequest('http://x/api/v1/customers?status=xx'))
    expect(r2.status).toBe(400)
    const r3 = await GET(makeRequest('http://x/api/v1/customers?tier=standard'))
    const j3 = await r3.json(); expect(j3.total).toBe(1)
    const r4 = await GET(makeRequest('http://x/api/v1/customers?tier=xx'))
    expect(r4.status).toBe(400)
  })
  it('GET /:id 404 / 200', async () => {
    const r1 = await GET_BY_ID(makeRequest('http://x'), { params: { id: 'nope' } })
    expect(r1.status).toBe(404)
    const c = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B' } }))
    const { item: cu } = await c.json()
    const r2 = await GET_BY_ID(makeRequest('http://x'), { params: { id: cu.id } })
    expect(r2.status).toBe(200)
  })
  it('PATCH state transitions', async () => {
    const c = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B' } }))
    const { item: cu } = await c.json()
    for (const action of ['deactivate', 'activate', 'block']) {
      const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action } }), { params: { id: cu.id } })
      expect(r.status).toBe(200)
    }
    const r = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'unknown' } }), { params: { id: cu.id } })
    expect(r.status).toBe(500)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'activate' } }), { params: { id: 'nope' } })
    expect(r2.status).toBe(404)
  })
  it('PATCH tier / address / note / activity', async () => {
    const c = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B' } }))
    const { item: cu } = await c.json()
    const r1 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'upgradeTier', tier: 'vip' } }), { params: { id: cu.id } })
    expect(r1.status).toBe(200)
    const r2 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'addAddress', label: 'Home', fullName: 'A', line1: '1', city: 'C', postalCode: '00000', country: 'US', isDefault: true } }), { params: { id: cu.id } })
    expect(r2.status).toBe(200)
    const r3 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'addNote', body: 'hello', authorId: 'a', authorName: 'A' } }), { params: { id: cu.id } })
    expect(r3.status).toBe(200)
    const r4 = await PATCH(makeRequest('http://x', { method: 'PATCH', body: { action: 'recordActivity', type: 'login', description: 'logged in' } }), { params: { id: cu.id } })
    expect(r4.status).toBe(200)
  })
  it('DELETE works for orderless customers', async () => {
    const c = await POST(makeRequest('http://x/api/v1/customers', { method: 'POST', body: { email: 'a@b.co', firstName: 'A', lastName: 'B' } }))
    const { item: cu } = await c.json()
    const r1 = await DELETE(makeRequest('http://x'), { params: { id: cu.id } })
    expect(r1.status).toBe(200)
  })
})
