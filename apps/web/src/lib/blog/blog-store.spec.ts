import { describe, expect, it } from 'vitest'
import { createBlogStore, getCategoryByCode, getCategoryById, getCategoryBySlug, getPostById, getPostBySlug, listAllCategories, listAllComments, listAllPosts, listCategories, listCommentsByPost, listCommentsByStatus, listPosts, listPostsByCategory, listPostsByTag, nextCategorySequence, nextCommentSequence, nextPostSequence } from './blog-store'
import { appendBlogEvent } from './blog-store'
import type { BlogCategoryRecord, BlogPost, BlogComment } from './blog-types'

function cat(overrides: Partial<BlogCategoryRecord> = {}): BlogCategoryRecord {
  return {
    id: 'cat_a',
    code: 'style_guide',
    name: 'Style Guide',
    description: 'Style content',
    slug: 'style-guide',
    postCount: 0,
    active: true,
    displayOrder: 1,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function post(overrides: Partial<BlogPost> = {}): BlogPost {
  return {
    id: 'p1',
    slug: 'foo',
    title: 'Foo',
    excerpt: 'ex',
    body: 'b',
    status: 'published',
    categoryCode: 'style_guide',
    authorName: 'A',
    tags: ['t1'],
    readingTimeMinutes: 1,
    viewCount: 0,
    commentCount: 0,
    relatedSkus: [],
    featured: false,
    pinnedToTop: false,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    publishedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function cmt(overrides: Partial<BlogComment> = {}): BlogComment {
  return {
    id: 'c1',
    commentNumber: 'CMT-000001',
    postId: 'p1',
    authorName: 'A',
    body: 'b',
    status: 'pending',
    helpfulCount: 0,
    reportedCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('blog-store', () => {
  it('createBlogStore initializes empty collections', () => {
    const s = createBlogStore()
    expect(s.categories.size).toBe(0)
    expect(s.posts.size).toBe(0)
    expect(s.comments.size).toBe(0)
    expect(s.categorySequence).toBe(0)
    expect(s.postSequence).toBe(0)
    expect(s.commentSequence).toBe(0)
    expect(s.auditLog).toEqual([])
  })

  it('next*Sequence increment monotonically', () => {
    const s = createBlogStore()
    expect(nextCategorySequence(s)).toBe(1)
    expect(nextCategorySequence(s)).toBe(2)
    expect(nextPostSequence(s)).toBe(1)
    expect(nextCommentSequence(s)).toBe(1)
  })

  it('lookup helpers return records by id/code/slug', () => {
    const s = createBlogStore()
    s.categories.set('a', cat({ id: 'a' }))
    expect(getCategoryById(s, 'a')?.code).toBe('style_guide')
    expect(getCategoryByCode(s, 'style_guide')?.id).toBe('a')
    expect(getCategoryBySlug(s, 'style-guide')?.id).toBe('a')
    expect(getCategoryById(s, 'nope')).toBeUndefined()
  })

  it('post lookups by id and slug', () => {
    const s = createBlogStore()
    s.posts.set('p', post({ id: 'p' }))
    expect(getPostById(s, 'p')?.slug).toBe('foo')
    expect(getPostBySlug(s, 'foo')?.id).toBe('p')
    expect(getPostById(s, 'nope')).toBeUndefined()
  })

  it('listCategories filters inactive and sorts by displayOrder', () => {
    const s = createBlogStore()
    s.categories.set('a', cat({ id: 'a', displayOrder: 2, active: true }))
    s.categories.set('b', cat({ id: 'b', displayOrder: 1, active: false }))
    s.categories.set('c', cat({ id: 'c', displayOrder: 1, code: 'news', slug: 'news', active: true }))
    expect(listCategories(s).map((c) => c.id)).toEqual(['c', 'a'])
    expect(listCategories(s, true).map((c) => c.id)).toEqual(['b', 'c', 'a'])
    expect(listAllCategories(s).map((c) => c.id)).toEqual(['b', 'c', 'a'])
  })

  it('listPosts filters drafts by default and sorts by publishedAt desc', () => {
    const s = createBlogStore()
    s.posts.set('a', post({ id: 'a', status: 'published', publishedAt: '2025-01-02T00:00:00.000Z', createdAt: '2025-01-02T00:00:00.000Z' }))
    s.posts.set('b', post({ id: 'b', status: 'draft', createdAt: '2025-01-05T00:00:00.000Z' }))
    s.posts.set('c', post({ id: 'c', status: 'published', publishedAt: '2025-01-03T00:00:00.000Z', createdAt: '2025-01-03T00:00:00.000Z' }))
    expect(listPosts(s).map((p) => p.id)).toEqual(['c', 'a'])
    expect(listPosts(s, true).length).toBe(3)
    expect(listAllPosts(s).map((p) => p.id)).toEqual(['b', 'c', 'a'])
  })

  it('listPostsByCategory and listPostsByTag', () => {
    const s = createBlogStore()
    s.posts.set('a', post({ id: 'a', categoryCode: 'style_guide', tags: ['t1'] }))
    s.posts.set('b', post({ id: 'b', categoryCode: 'news', tags: ['t2'] }))
    s.posts.set('c', post({ id: 'c', categoryCode: 'style_guide', tags: ['t2'] }))
    expect(listPostsByCategory(s, 'style_guide').length).toBe(2)
    expect(listPostsByTag(s, 't2').length).toBe(2)
  })

  it('comment listing helpers', () => {
    const s = createBlogStore()
    s.comments.set('a', cmt({ id: 'a', postId: 'p1', createdAt: '2025-01-01T00:00:00.000Z' }))
    s.comments.set('b', cmt({ id: 'b', postId: 'p1', status: 'approved', createdAt: '2025-01-02T00:00:00.000Z' }))
    s.comments.set('c', cmt({ id: 'c', postId: 'p2', status: 'approved', createdAt: '2025-01-03T00:00:00.000Z' }))
    expect(listCommentsByPost(s, 'p1').map((c) => c.id)).toEqual(['a', 'b'])
    expect(listCommentsByStatus(s, 'approved').length).toBe(2)
    expect(listAllComments(s).map((c) => c.id)).toEqual(['c', 'b', 'a'])
  })

  it('appendBlogEvent records audit entries', () => {
    const s = createBlogStore()
    appendBlogEvent(s, 'post.created', { id: 'x' })
    expect(s.auditLog.length).toBe(1)
    expect(s.auditLog[0]?.type).toBe('post.created')
  })
})
