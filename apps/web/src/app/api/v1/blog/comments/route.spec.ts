import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { POST as POST_CAT } from '../categories/route'
import { POST as POST_POST } from '../posts/route'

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

async function seedPost(): Promise<{ id: string }> {
  await POST_CAT(makeRequest('http://localhost/x', { method: 'POST', body: { code: 'style_guide', name: 'A', description: '', slug: 'a' } }))
  const r = await POST_POST(makeRequest('http://localhost/x', { method: 'POST', body: { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' } }))
  const j = (await r.json()) as { post: { id: string } }
  return j.post
}

describe('GET /api/v1/blog/comments', () => {
  it('filters by postId and status', async () => {
    const p = await seedPost()
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const byPost = await GET(makeRequest('http://localhost/api/v1/blog/comments?postId=' + p.id))
    const j1 = (await byPost.json()) as { total: number }
    expect(j1.total).toBe(2)
    const byStatus = await GET(makeRequest('http://localhost/api/v1/blog/comments?status=pending'))
    const j2 = (await byStatus.json()) as { total: number }
    expect(j2.total).toBe(2)
    const all = await GET(makeRequest('http://localhost/api/v1/blog/comments'))
    const j3 = (await all.json()) as { total: number }
    expect(j3.total).toBe(2)
  })
})

describe('POST /api/v1/blog/comments', () => {
  it('creates a comment with status=pending', async () => {
    const p = await seedPost()
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await res.json()) as { comment: { id: string; status: string } }
    expect(res.status).toBe(201)
    expect(j.comment.status).toBe('pending')
  })

  it('returns 400 for empty body', async () => {
    const p = await seedPost()
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: '' } }))
    expect(res.status).toBe(400)
  })

  it('returns 400 for bad email', async () => {
    const p = await seedPost()
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b', authorEmail: 'bad' } }))
    expect(res.status).toBe(400)
  })

  it('returns 404 for unknown post', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: 'missing', authorName: 'A', body: 'b' } }))
    expect(res.status).toBe(404)
  })
})

describe('GET /api/v1/blog/comments/[id]', () => {
  it('returns the comment', async () => {
    const p = await seedPost()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await r.json()) as { comment: { id: string } }
    const res = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.comment.id } })
    expect(res.status).toBe(200)
  })

  it('returns 404 for missing', async () => {
    const res = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('PATCH /api/v1/blog/comments/[id]', () => {
  it('updates the comment', async () => {
    const p = await seedPost()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await r.json()) as { comment: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { body: 'b2' } }), { params: { id: j.comment.id } })
    const j2 = (await res.json()) as { comment: { body: string } }
    expect(j2.comment.body).toBe('b2')
  })
})

describe('DELETE /api/v1/blog/comments/[id]', () => {
  it('deletes the comment', async () => {
    const p = await seedPost()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await r.json()) as { comment: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.comment.id } })
    expect(res.status).toBe(200)
  })
})

describe('POST /api/v1/blog/comments/[id] actions', () => {
  it('approve / reject / spam / helpful actions', async () => {
    const p = await seedPost()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await r.json()) as { comment: { id: string } }
    const a = await POST_BY_ID(makeRequest('http://localhost/x?action=approve', { method: 'POST', body: { moderatedBy: 'm' } }), { params: { id: j.comment.id } })
    const ja = (await a.json()) as { comment: { status: string } }
    expect(ja.comment.status).toBe('approved')
    const rj = await POST_BY_ID(makeRequest('http://localhost/x?action=reject', { method: 'POST', body: { moderatedBy: 'm' } }), { params: { id: j.comment.id } })
    const jr = (await rj.json()) as { comment: { status: string } }
    expect(jr.comment.status).toBe('rejected')
    const sp = await POST_BY_ID(makeRequest('http://localhost/x?action=spam', { method: 'POST', body: { moderatedBy: 'm' } }), { params: { id: j.comment.id } })
    const js = (await sp.json()) as { comment: { status: string } }
    expect(js.comment.status).toBe('spam')
    const hf = await POST_BY_ID(makeRequest('http://localhost/x?action=helpful', { method: 'POST' }), { params: { id: j.comment.id } })
    const jh = (await hf.json()) as { comment: { helpfulCount: number } }
    expect(jh.comment.helpfulCount).toBe(1)
  })

  it('unknown action returns 400', async () => {
    const p = await seedPost()
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { postId: p.id, authorName: 'A', body: 'b' } }))
    const j = (await r.json()) as { comment: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.comment.id } })
    expect(res.status).toBe(400)
  })
})
