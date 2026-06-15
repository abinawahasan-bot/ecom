import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE } from './[id]/route'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'

vi.mock('@/lib/blog/blog-route-store', () => {
  const store = {
    categories: new Map(),
    posts: new Map(),
    comments: new Map(),
    categorySequence: 0,
    postSequence: 0,
    commentSequence: 0,
    auditLog: [],
  }
  return {
    getBlogRouteStore: () => store,
    setBlogRouteStore: () => undefined,
    resetBlogRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getBlogRouteStore()
  s.categories.clear()
  s.posts.clear()
  s.comments.clear()
  s.categorySequence = 0
  s.postSequence = 0
  s.commentSequence = 0
  s.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/blog/categories', () => {
  it('returns empty list initially', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/blog/categories'))
    const j = (await res.json()) as { categories: unknown[]; total: number }
    expect(res.status).toBe(200)
    expect(j.categories).toEqual([])
    expect(j.total).toBe(0)
  })

  it('includeInactive=true surfaces inactive entries', async () => {
    const s = getBlogRouteStore()
    s.categories.set('a', { id: 'a', code: 'style_guide', name: 'A', description: '', slug: 'a', postCount: 0, active: false, displayOrder: 1, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' })
    const res = await GET(makeRequest('http://localhost/api/v1/blog/categories?includeInactive=true'))
    const j = (await res.json()) as { total: number }
    expect(j.total).toBe(1)
  })
})

describe('POST /api/v1/blog/categories', () => {
  it('creates a category and returns 201', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/blog/categories', {
      method: 'POST',
      body: { code: 'style_guide', name: 'Style', description: 'd', slug: 'style' },
    }))
    const j = (await res.json()) as { category: { id: string; code: string } }
    expect(res.status).toBe(201)
    expect(j.category.code).toBe('style_guide')
  })

  it('returns 400 on invalid code', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/blog/categories', {
      method: 'POST',
      body: { code: 'bogus', name: 'X', description: '', slug: 'valid-slug' },
    }))
    expect(res.status).toBe(400)
  })

  it('returns 400 on bad slug', async () => {
    const res = await POST(makeRequest('http://localhost/api/v1/blog/categories', {
      method: 'POST',
      body: { code: 'style_guide', name: 'X', description: '', slug: 'Bad Slug' },
    }))
    expect(res.status).toBe(400)
  })

  it('returns 409 on duplicate code', async () => {
    await POST(makeRequest('http://localhost/api/v1/blog/categories', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
    const res = await POST(makeRequest('http://localhost/api/v1/blog/categories', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'b' } }))
    expect(res.status).toBe(409)
  })
})

describe('GET /api/v1/blog/categories/[id]', () => {
  it('returns the category', async () => {
    const r = await POST(makeRequest('http://localhost/api/v1/blog/categories', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
    const j = (await r.json()) as { category: { id: string } }
    const res = await GET_BY_ID(makeRequest('http://localhost/api/v1/blog/categories/' + j.category.id), { params: { id: j.category.id } })
    expect(res.status).toBe(200)
  })

  it('returns 404 for missing', async () => {
    const res = await GET_BY_ID(makeRequest('http://localhost/api/v1/blog/categories/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/blog/categories/[id]', () => {
  it('updates the category', async () => {
    const r = await POST(makeRequest('http://localhost/api/v1/blog/categories', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
    const j = (await r.json()) as { category: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/api/v1/blog/categories/' + j.category.id, { method: 'PATCH', body: { name: 'B' } }), { params: { id: j.category.id } })
    const j2 = (await res.json()) as { category: { name: string } }
    expect(j2.category.name).toBe('B')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/api/v1/blog/categories/missing', { method: 'PATCH', body: { name: 'X' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/blog/categories/[id]', () => {
  it('deletes the category', async () => {
    const r = await POST(makeRequest('http://localhost/api/v1/blog/categories', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
    const j = (await r.json()) as { category: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/api/v1/blog/categories/' + j.category.id), { params: { id: j.category.id } })
    expect(res.status).toBe(200)
  })

  it('returns 404 for missing', async () => {
    const res = await DELETE(makeRequest('http://localhost/api/v1/blog/categories/missing'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})
