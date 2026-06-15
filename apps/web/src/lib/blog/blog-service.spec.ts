import { describe, expect, it } from 'vitest'
import { createBlogStore, getCategoryById, getPostById, listAllComments, listCommentsByPost, listPostsByCategory } from './blog-store'
import {
  archivePost,
  approveComment,
  createCategory,
  createComment,
  createPost,
  deleteCategory,
  deleteComment,
  deletePost,
  getPostsByTag,
  getPublishedPostsInWindow,
  getRelatedPostsForPost,
  getTotalApprovedCommentCountForPost,
  incrementCommentHelpful,
  incrementPostViewCount,
  markCommentSpam,
  publishPost,
  rejectComment,
  schedulePost,
  updateCategory,
  updateComment,
  updatePost,
} from './blog-service'

describe('blog-service: categories', () => {
  it('createCategory validates code, name, slug, dedupes by code/slug', () => {
    const s = createBlogStore()
    const c = createCategory(s, { code: 'style_guide', name: 'Style Guide', description: 'd', slug: 'style-guide' })
    expect(c.code).toBe('style_guide')
    expect(() => createCategory(s, { code: 'style_guide', name: 'X', description: 'x', slug: 'other' })).toThrow(/already exists/)
    expect(() => createCategory(s, { code: 'news', name: 'X', description: 'x', slug: 'style-guide' })).toThrow(/already exists/)
    expect(() => createCategory(s, { code: 'bogus', name: 'X', description: 'x', slug: 'valid' })).toThrow(/Invalid category/)
    expect(() => createCategory(s, { code: 'news', name: '', description: 'x', slug: 'valid' })).toThrow(/required/i)
    expect(() => createCategory(s, { code: 'news', name: 'X', description: 'x', slug: 'Bad Slug' })).toThrow(/kebab/)
  })

  it('updateCategory renames and detaches optional fields', () => {
    const s = createBlogStore()
    const c = createCategory(s, { code: 'news', name: 'News', description: 'd', slug: 'news' })
    const updated = updateCategory(s, c.id, { name: '  News2  ', displayOrder: 5, active: false, heroImageUrl: 'https://x' })
    expect(updated.name).toBe('News2')
    expect(updated.displayOrder).toBe(5)
    expect(updated.active).toBe(false)
    expect(updated.heroImageUrl).toBe('https://x')
  })

  it('updateCategory detects slug collisions and rejects empty name', () => {
    const s = createBlogStore()
    const a = createCategory(s, { code: 'news', name: 'A', description: '', slug: 'a' })
    createCategory(s, { code: 'style_guide', name: 'B', description: '', slug: 'b' })
    expect(() => updateCategory(s, a.id, { slug: 'b' })).toThrow(/already exists/)
    expect(() => updateCategory(s, a.id, { name: '   ' })).toThrow(/empty/)
  })

  it('deleteCategory fails when posts exist and succeeds when empty', () => {
    const s = createBlogStore()
    const c = createCategory(s, { code: 'news', name: 'N', description: '', slug: 'n' })
    expect(() => deleteCategory(s, c.id)).not.toThrow()
    const c2 = createCategory(s, { code: 'style_guide', name: 'N2', description: '', slug: 'n2' })
    createPost(s, { slug: 'p1', title: 'P', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    expect(() => deleteCategory(s, c2.id)).toThrow(/post/)
  })

  it('updateCategory missing throws NotFound', () => {
    const s = createBlogStore()
    expect(() => updateCategory(s, 'nope', { name: 'X' })).toThrow(/not found/i)
  })
})

describe('blog-service: posts', () => {
  function setup() {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'Style', description: '', slug: 'style' })
    return s
  }

  it('createPost sets default reading time and slug-uniqueness', () => {
    const s = setup()
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'word '.repeat(400).trim(), categoryCode: 'style_guide', authorName: 'A' })
    expect(p.status).toBe('draft')
    expect(p.readingTimeMinutes).toBe(2)
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/already exists/)
  })

  it('createPost validates all required fields', () => {
    const s = setup()
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'bogus', authorName: 'A' })).toThrow(/Invalid category/)
    expect(() => createPost(s, { slug: 'BAD', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/kebab/)
    expect(() => createPost(s, { slug: 'p1', title: '', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/Title/)
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: '', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/Excerpt/)
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: '', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/Body/)
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: '' })).toThrow(/Author/)
  })

  it('createPost enforces tag and related-sku limits', () => {
    const s = setup()
    expect(() => createPost(s, {
      slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A',
      tags: new Array(20).fill('t'),
    })).toThrow(/tags/)
    expect(() => createPost(s, {
      slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A',
      relatedSkus: new Array(50).fill('S'),
    })).toThrow(/related/i)
  })

  it('createPost with status=published sets publishedAt; with status=scheduled stores scheduledFor', () => {
    const s = setup()
    const a = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'published' })
    expect(a.publishedAt).toBeDefined()
    expect(a.scheduledFor).toBeUndefined()
    const b = createPost(s, { slug: 'p2', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'scheduled', scheduledFor: '2099-01-01T00:00:00.000Z' })
    expect(b.scheduledFor).toBe('2099-01-01T00:00:00.000Z')
    expect(b.publishedAt).toBeUndefined()
  })

  it('createPost increments category postCount and unknown category 404s', () => {
    const s = createBlogStore()
    expect(() => createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })).toThrow(/not found/i)
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const cat = Array.from(s.categories.values())[0]
    expect(cat?.postCount).toBe(1)
  })

  it('updatePost edits fields and respects state transitions', () => {
    const s = setup()
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const updated = updatePost(s, p.id, { title: 'New', excerpt: 'New Ex', featured: true })
    expect(updated.title).toBe('New')
    expect(updated.featured).toBe(true)
    expect(() => updatePost(s, p.id, { status: 'archived' })).not.toThrow()
    expect(() => updatePost(s, p.id, { status: 'published' })).toThrow(/transition/i)
  })

  it('updatePost recategorizes, decreases old category, increases new', () => {
    const s = setup()
    createCategory(s, { code: 'news', name: 'N', description: '', slug: 'n' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    updatePost(s, p.id, { categoryCode: 'news' })
    const cats = Array.from(s.categories.values()).sort((a, b) => a.code.localeCompare(b.code))
    expect(cats[0]?.postCount).toBe(1)
    expect(cats[1]?.postCount).toBe(0)
  })

  it('publishPost and archivePost work; publish requires valid source state', () => {
    const s = setup()
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const pub = publishPost(s, p.id)
    expect(pub.status).toBe('published')
    expect(pub.publishedAt).toBeDefined()
    const arch = archivePost(s, p.id)
    expect(arch.status).toBe('archived')
    const p2 = createPost(s, { slug: 'p2', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    archivePost(s, p2.id)
    expect(() => publishPost(s, p2.id)).toThrow(/transition/i)
    expect(() => publishPost(s, 'nope')).toThrow(/not found/i)
  })

  it('schedulePost requires future timestamp and valid source', () => {
    const s = setup()
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const sch = schedulePost(s, p.id, '2099-01-01T00:00:00.000Z')
    expect(sch.status).toBe('scheduled')
    expect(() => schedulePost(s, p.id, '2000-01-01T00:00:00.000Z')).toThrow(/future/)
  })

  it('incrementPostViewCount throws for missing post', () => {
    const s = setup()
    expect(() => incrementPostViewCount(s, 'nope')).toThrow(/not found/i)
  })

  it('deletePost cascades comments and decrements category count', () => {
    const s = setup()
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    deletePost(s, p.id)
    expect(getPostById(s, p.id)).toBeUndefined()
    expect(s.comments.size).toBe(0)
    expect(Array.from(s.categories.values())[0]?.postCount).toBe(0)
  })

  it('getRelatedPostsForPost returns same category, published, excluding self', () => {
    const s = setup()
    const a = createPost(s, { slug: 'a', title: 'A', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'published' })
    createPost(s, { slug: 'b', title: 'B', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'published' })
    createPost(s, { slug: 'c', title: 'C', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'draft' })
    const rel = getRelatedPostsForPost(s, a.id, 5)
    expect(rel.length).toBe(1)
    expect(rel[0]?.slug).toBe('b')
  })

  it('getPostsByTag and getPublishedPostsInWindow', () => {
    const s = setup()
    createPost(s, { slug: 'a', title: 'A', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'published', tags: ['t1', 't2'] })
    createPost(s, { slug: 'b', title: 'B', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A', status: 'draft', tags: ['t1'] })
    expect(getPostsByTag(s, 't1').length).toBe(2)
    expect(getPostsByTag(s, 'missing').length).toBe(0)
    const inWindow = getPublishedPostsInWindow(s, '2024-01-01T00:00:00.000Z', '2030-01-01T00:00:00.000Z')
    expect(inWindow.length).toBe(1)
    const inWindow2 = getPublishedPostsInWindow(s, '2030-01-01T00:00:00.000Z', '2031-01-01T00:00:00.000Z')
    expect(inWindow2.length).toBe(0)
  })
})

describe('blog-service: comments', () => {
  it('createComment validates author, body, post, parent, email', () => {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    expect(() => createComment(s, { postId: 'nope', authorName: 'A', body: 'b' })).toThrow(/not found/i)
    expect(() => createComment(s, { postId: p.id, authorName: '', body: 'b' })).toThrow(/Author/)
    expect(() => createComment(s, { postId: p.id, authorName: 'A', body: '' })).toThrow(/body/i)
    expect(() => createComment(s, { postId: p.id, authorName: 'A', body: 'b', authorEmail: 'bad' })).toThrow(/email/i)
    const c = createComment(s, { postId: p.id, authorName: 'A', body: 'b', authorEmail: 'a@b.co' })
    expect(c.status).toBe('pending')
    expect(() => createComment(s, { postId: p.id, authorName: 'A', body: 'b', parentCommentId: 'nope' })).toThrow(/not found/i)
  })

  it('createComment increments post comment count', () => {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    expect(getPostById(s, p.id)?.commentCount).toBe(1)
  })

  it('updateComment, approve, reject, mark-spam, delete; record moderatedAt', () => {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const c = createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    const approved = approveComment(s, c.id, 'mod1')
    expect(approved.status).toBe('approved')
    expect(approved.moderatedBy).toBe('mod1')
    expect(approved.moderatedAt).toBeDefined()
    expect(rejectComment(s, c.id, 'mod1').status).toBe('rejected')
    expect(markCommentSpam(s, c.id, 'mod1').status).toBe('spam')
    expect(() => updateComment(s, c.id, { body: 'new' })).not.toThrow()
    expect(() => updateComment(s, c.id, { body: '' })).toThrow(/empty/)
    expect(() => updateComment(s, c.id, { status: 'bogus' as 'pending' })).toThrow(/Invalid status/)
    deleteComment(s, c.id)
    expect(s.comments.size).toBe(0)
  })

  it('incrementCommentHelpful bumps counter; throws on missing', () => {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const c = createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    const h = incrementCommentHelpful(s, c.id)
    expect(h.helpfulCount).toBe(1)
    expect(() => incrementCommentHelpful(s, 'nope')).toThrow(/not found/i)
  })

  it('getTotalApprovedCommentCountForPost counts approved', () => {
    const s = createBlogStore()
    createCategory(s, { code: 'style_guide', name: 'S', description: '', slug: 's' })
    const p = createPost(s, { slug: 'p1', title: 'T', excerpt: 'e', body: 'b', categoryCode: 'style_guide', authorName: 'A' })
    const c1 = createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    const c2 = createComment(s, { postId: p.id, authorName: 'A', body: 'b' })
    approveComment(s, c1.id, 'm')
    expect(getTotalApprovedCommentCountForPost(s, p.id)).toBe(1)
    approveComment(s, c2.id, 'm')
    expect(getTotalApprovedCommentCountForPost(s, p.id)).toBe(2)
    expect(listCommentsByPost(s, p.id).length).toBe(2)
    expect(listAllComments(s).length).toBe(2)
    expect(listPostsByCategory(s, 'style_guide').length).toBe(1)
  })
})
