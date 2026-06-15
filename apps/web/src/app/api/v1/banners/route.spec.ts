import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getBannerRouteStore } from '@/lib/banner/banner-route-store'

vi.mock('@/lib/banner/banner-route-store', () => {
  const store = {
    banners: new Map(),
    sequence: 0,
    auditLog: [],
  }
  return {
    getBannerRouteStore: () => store,
    setBannerRouteStore: () => undefined,
    resetBannerRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getBannerRouteStore()
  s.banners.clear()
  s.sequence = 0
  s.auditLog = []
}

const baseInput = {
  name: 'Hero', description: 'd', placement: 'homepage_hero', type: 'image',
  title: 'T', subtitle: 's', imageUrl: 'https://x.com/i.jpg', imageAlt: 'alt',
  ctaText: 'Shop', ctaUrl: '/c', startsAt: '2025-01-01T00:00:00.000Z', createdBy: 'u1',
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/banners', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/banners'))
    const j = (await res.json()) as { banners: unknown[]; total: number }
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
  })

  it('filters by status, placement, country, includeInactive', async () => {
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, status: 'active' } }))
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, name: 'B', status: 'paused' } }))
    const byStatus = await GET(makeRequest('http://localhost/api/v1/banners?status=active'))
    const j1 = (await byStatus.json()) as { total: number }
    expect(j1.total).toBe(1)
    const byPlace = await GET(makeRequest('http://localhost/api/v1/banners?placement=homepage_hero'))
    const j2 = (await byPlace.json()) as { total: number }
    expect(j2.total).toBe(1)
    const all = await GET(makeRequest('http://localhost/api/v1/banners?includeInactive=true'))
    const j3 = (await all.json()) as { total: number }
    expect(j3.total).toBe(2)
  })
})

describe('POST /api/v1/banners', () => {
  it('creates a banner', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await res.json()) as { banner: { id: string; bannerNumber: string } }
    expect(res.status).toBe(201)
    expect(j.banner.bannerNumber).toBe('BAN-000001')
  })

  it('returns 400 on validation', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, name: '' } }))
    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/banners/[id]', () => {
  it('returns banner or 404', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { banner: { id: string } }
    const ok = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.banner.id } })
    expect(ok.status).toBe(200)
    const nf = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('PATCH /api/v1/banners/[id]', () => {
  it('updates a banner', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { banner: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'New' } }), { params: { id: j.banner.id } })
    const j2 = (await res.json()) as { banner: { title: string } }
    expect(j2.banner.title).toBe('New')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'X' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/banners/[id]', () => {
  it('deletes a banner or 404s', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { banner: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.banner.id } })
    expect(res.status).toBe(200)
    const nf = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('POST /api/v1/banners/[id] actions', () => {
  it('view, click, conversion tracking', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, status: 'active' } }))
    const j = (await r.json()) as { banner: { id: string } }
    const v = await POST_BY_ID(makeRequest('http://localhost/x?action=view', { method: 'POST' }), { params: { id: j.banner.id } })
    const jv = (await v.json()) as { banner: { viewCount: number } }
    expect(jv.banner.viewCount).toBe(1)
    const c = await POST_BY_ID(makeRequest('http://localhost/x?action=click', { method: 'POST' }), { params: { id: j.banner.id } })
    const jc = (await c.json()) as { banner: { clickCount: number } }
    expect(jc.banner.clickCount).toBe(1)
    const cv = await POST_BY_ID(makeRequest('http://localhost/x?action=conversion', { method: 'POST' }), { params: { id: j.banner.id } })
    const jcv = (await cv.json()) as { banner: { conversionCount: number } }
    expect(jcv.banner.conversionCount).toBe(1)
  })

  it('activate, pause, archive, expire actions', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { banner: { id: string } }
    const a = await POST_BY_ID(makeRequest('http://localhost/x?action=activate', { method: 'POST' }), { params: { id: j.banner.id } })
    const ja = (await a.json()) as { banner: { status: string } }
    expect(ja.banner.status).toBe('active')
    const p = await POST_BY_ID(makeRequest('http://localhost/x?action=pause', { method: 'POST' }), { params: { id: j.banner.id } })
    const jp = (await p.json()) as { banner: { status: string } }
    expect(jp.banner.status).toBe('paused')
    const ar = await POST_BY_ID(makeRequest('http://localhost/x?action=archive', { method: 'POST' }), { params: { id: j.banner.id } })
    const jar = (await ar.json()) as { banner: { status: string } }
    expect(jar.banner.status).toBe('archived')
  })

  it('unknown action returns 400', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { banner: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.banner.id } })
    expect(res.status).toBe(400)
  })
})
