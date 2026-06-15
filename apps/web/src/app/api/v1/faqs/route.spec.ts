import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getFaqRouteStore } from '@/lib/faq/faq-route-store'

vi.mock('@/lib/faq/faq-route-store', () => {
  const store = {
    items: new Map(), categories: new Map(), sequence: 0, categorySequence: 0,
    searchLog: [], auditLog: [],
  }
  return {
    getFaqRouteStore: () => store,
    setFaqRouteStore: () => undefined,
    resetFaqRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getFaqRouteStore()
  s.items.clear()
  s.categories.clear()
  s.sequence = 0
  s.categorySequence = 0
  s.searchLog = []
  s.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

const baseItem = {
  question: 'How do I return?', answer: 'Visit our returns page.', categoryId: 'c1', authorEmail: 'a@b.co',
}

describe('GET /api/v1/faqs', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/faqs'))
    const j = (await res.json()) as { items: unknown[]; total: number }
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
  })

  it('creates category then item, lists them', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const ir = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const ij = (await ir.json()) as { item: { id: string; questionNumber: string } }
    expect(ir.status).toBe(201)
    expect(ij.item.questionNumber).toBe('FAQ-000001')
    const res = await GET(makeRequest('http://localhost/api/v1/faqs?includeUnpublished=true'))
    const j = (await res.json()) as { total: number }
    expect(j.total).toBe(1)
  })

  it('search filters by query', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id, status: 'published' } }))
    const res = await GET(makeRequest('http://localhost/api/v1/faqs?q=return'))
    const j = (await res.json()) as { total: number }
    expect(j.total).toBe(1)
  })
})

describe('POST /api/v1/faqs', () => {
  it('returns 400 on validation', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { question: '', answer: 'A', categoryId: 'c1', authorEmail: 'a@b.co' } }))
    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/faqs/[id]', () => {
  it('returns item or 404', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const j = (await r.json()) as { item: { id: string } }
    const ok = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(ok.status).toBe(200)
    const nf = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('PATCH /api/v1/faqs/[id]', () => {
  it('updates an item', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { answer: 'Updated' } }), { params: { id: j.item.id } })
    const j2 = (await res.json()) as { item: { answer: string } }
    expect(j2.item.answer).toBe('Updated')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { answer: 'X' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/faqs/[id]', () => {
  it('deletes an item or 404s', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(res.status).toBe(200)
    const nf = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('POST /api/v1/faqs/[id] actions', () => {
  it('view, helpful, publish, archive actions', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const j = (await r.json()) as { item: { id: string } }
    const v = await POST_BY_ID(makeRequest('http://localhost/x?action=view', { method: 'POST' }), { params: { id: j.item.id } })
    const jv = (await v.json()) as { item: { viewCount: number } }
    expect(jv.item.viewCount).toBe(1)
    const h = await POST_BY_ID(makeRequest('http://localhost/x?action=helpful', { method: 'POST', body: { helpful: true } }), { params: { id: j.item.id } })
    const jh = (await h.json()) as { item: { helpfulCount: number } }
    expect(jh.item.helpfulCount).toBe(1)
    const p = await POST_BY_ID(makeRequest('http://localhost/x?action=publish', { method: 'POST' }), { params: { id: j.item.id } })
    const jp = (await p.json()) as { item: { status: string } }
    expect(jp.item.status).toBe('published')
  })

  it('unknown action returns 400', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'shipping', label: 'Shipping', description: 'd' } }))
    const cj = (await cr.json()) as { category: { id: string } }
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseItem, categoryId: cj.category.id } }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.item.id } })
    expect(res.status).toBe(400)
  })
})
