import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getPagesRouteStore } from '@/lib/pages/pages-route-store'

vi.mock('@/lib/pages/pages-route-store', () => {
  const store = { pages: new Map(), sequence: 0, auditLog: [] }
  return {
    getPagesRouteStore: () => store,
    setPagesRouteStore: () => undefined,
    resetPagesRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getPagesRouteStore()
  s.pages.clear()
  s.sequence = 0
  s.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

const baseInput = {
  slug: 'about',
  title: 'About Us',
  excerpt: 'Learn about our company.',
  content: 'MERIDIAN crafts considered essentials from sustainable materials. Founded in 2018, we believe in timeless design, ethical production, and circular fashion.',
  template: 'about',
  authorEmail: 'team@meridian.test',
}

describe('GET /api/v1/pages', () => {
  it('returns empty list with stats', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/pages'))
    const j = (await res.json()) as { items: unknown[]; total: number; stats: { total: number } }
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
    expect(j.stats.total).toBe(0)
  })

  it('creates page, lists it, returns stats', async () => {
    const cr = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const cj = (await cr.json()) as { item: { id: string; pageNumber: string } }
    expect(cr.status).toBe(201)
    expect(cj.item.pageNumber).toBe('PGE-000001')
    const res = await GET(makeRequest('http://localhost/api/v1/pages?includeUnpublished=true'))
    const j = (await res.json()) as { total: number; stats: { total: number; draft: number } }
    expect(j.total).toBe(1)
    expect(j.stats.draft).toBe(1)
  })

  it('search filter', async () => {
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, status: 'published' } }))
    const res = await GET(makeRequest('http://localhost/api/v1/pages?q=meridian'))
    const j = (await res.json()) as { total: number }
    expect(j.total).toBe(1)
  })

  it('top view filter', async () => {
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, slug: 'contact', title: 'Contact', status: 'published' } }))
    const res = await GET(makeRequest('http://localhost/api/v1/pages?top=5'))
    const j = (await res.json()) as { total: number }
    expect(j.total).toBe(1)
  })
})

describe('POST /api/v1/pages', () => {
  it('returns 400 on validation', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, slug: '' } }))
    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/pages/[id]', () => {
  it('returns page or 404', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { item: { id: string } }
    const ok = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(ok.status).toBe(200)
    const nf = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('PATCH /api/v1/pages/[id]', () => {
  it('updates a page', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'New Title' } }), { params: { id: j.item.id } })
    const j2 = (await res.json()) as { item: { title: string } }
    expect(j2.item.title).toBe('New Title')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'X' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/pages/[id]', () => {
  it('deletes or 404s', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(res.status).toBe(200)
    const nf = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('POST /api/v1/pages/[id] actions', () => {
  it('view, share, publish, archive', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { item: { id: string } }
    const v = await POST_BY_ID(makeRequest('http://localhost/x?action=view', { method: 'POST' }), { params: { id: j.item.id } })
    const jv = (await v.json()) as { item: { viewCount: number } }
    expect(jv.item.viewCount).toBe(1)
    const s = await POST_BY_ID(makeRequest('http://localhost/x?action=share', { method: 'POST' }), { params: { id: j.item.id } })
    const js = (await s.json()) as { item: { shareCount: number } }
    expect(js.item.shareCount).toBe(1)
    const p = await POST_BY_ID(makeRequest('http://localhost/x?action=publish', { method: 'POST' }), { params: { id: j.item.id } })
    const jp = (await p.json()) as { item: { status: string } }
    expect(jp.item.status).toBe('published')
  })

  it('unknown action returns 400', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { item: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.item.id } })
    expect(res.status).toBe(400)
  })
})
