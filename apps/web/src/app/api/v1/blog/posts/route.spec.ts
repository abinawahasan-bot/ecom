import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { POST as POST_CAT } from '../categories/route'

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

async function seedCategory(): Promise<{ id: string; code: string }> {
  const r = await POST_CAT(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
  const j = (await r.json()) as { category: { id: string; code: string } }
  return j.category
}

describe('GET /api/v1/blog/posts', () => {
  it('returns empty list initially', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/blog/posts'))
    const j = (await res.json()) as { posts: unknown[]; total: number }
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
  })

  it('filters by category, tag, includeNonPublished', async () => {
    const cat = await seedCategory()
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'published', tags: ['x'] } }))
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p2', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'draft' } }))
    const byCat = await GET(makeRequest('http://localhost/api/v1/blog/posts?category=' + cat.code))
    const j1 = (await byCat.json()) as { total: number }
    expect(j1.total).toBe(2)
    const byTag = await GET(makeRequest('http://localhost/api/v1/blog/posts?tag=x'))
    const j2 = (await byTag.json()) as { total: number }
    expect(j2.total).toBe(1)
    const all = await GET(makeRequest('http://localhost/api/v1/blog/posts?includeNonPublished=true'))
    const j3 = (await all.json()) as { total: number }
    expect(j3.total).toBe(2)
  })
})

describe('POST /api/v1/blog/posts', () => {
  it('creates a draft post and returns 201', async () => {
    await seedCategory()
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await res.json()) as { post: { id: string; status: string } }
    expect(res.status).toBe(201)
    expect(j.post.status).toBe('draft')
  })

  it('returns 400 on invalid category', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'bogus', authorName: 'A' } }))
    expect(res.status).toBe(400)
  })

  it('returns 400 on invalid slug', async () => {
    await seedCategory()
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'BAD', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    expect(res.status).toBe(400)
  })

  it('returns 409 on duplicate slug', async () => {
    await seedCategory()
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    expect(res.status).toBe(409)
  })
})

describe('GET /api/v1/blog/posts/[id]', () => {
  it('returns the post', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const res = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.post.id } })
    expect(res.status).toBe(200)
  })

  it('returns 404 for missing', async () => {
    const res = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/blog/posts/[id]', () => {
  it('updates the post', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'B' } }), { params: { id: j.post.id } })
    const j2 = (await res.json()) as { post: { title: string } }
    expect(j2.post.title).toBe('B')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { title: 'B' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/blog/posts/[id]', () => {
  it('deletes the post', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.post.id } })
    expect(res.status).toBe(200)
  })

  it('returns 404 for missing', async () => {
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('POST /api/v1/blog/posts/[id] actions', () => {
  it('view action increments view count', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string; viewCount: number } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=view', { method: 'POST' }), { params: { id: j.post.id } })
    const j2 = (await res.json()) as { post: { viewCount: number } }
    expect(j2.post.viewCount).toBe(1)
  })

  it('publish and archive actions', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const pub = await POST_BY_ID(makeRequest('http://localhost/x?action=publish', { method: 'POST' }), { params: { id: j.post.id } })
    const jp = (await pub.json()) as { post: { status: string } }
    expect(jp.post.status).toBe('published')
    const arc = await POST_BY_ID(makeRequest('http://localhost/x?action=archive', { method: 'POST' }), { params: { id: j.post.id } })
    const ja = (await arc.json()) as { post: { status: string } }
    expect(ja.post.status).toBe('archived')
  })

  it('schedule action requires future date', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=schedule', { method: 'POST', body: { scheduledFor: '2000-01-01T00:00:00.000Z' } }), { params: { id: j.post.id } })
    expect(res.status).toBe(400)
    const res2 = await POST_BY_ID(makeRequest('http://localhost/x?action=schedule', { method: 'POST', body: { scheduledFor: '2099-01-01T00:00:00.000Z' } }), { params: { id: j.post.id } })
    expect(res2.status).toBe(200)
  })

  it('unknown action returns 400', async () => {
    await seedCategory()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
    const j = (await r.json()) as { post: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.post.id } })
    expect(res.status).toBe(400)
  })
})
