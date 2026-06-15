import { describe, expect, it } from 'vitest'
import {
  blogCategoryOptions,
  blogCommentStatusOptions,
  blogPostStatusOptions,
  buildBlogAnalytics,
  filterBlogCommentsByStatus,
  filterBlogPostsByCategory,
  filterBlogPostsByStatus,
  formatBlogDate,
  formatBlogDateTime,
  sortBlogPostsByRecency,
  toBlogCategoryView,
  toBlogCommentView,
  toBlogPostView,
} from './blog-helpers'
import { buildBlogCategories, buildBlogComments, buildBlogPosts, buildBlogSeed } from './blog-test-fixtures'

describe('blog helpers and view mappers', () => {
  it('options expose canonical values', () => {
    expect(blogPostStatusOptions().map((o) => o.value)).toEqual(['draft', 'scheduled', 'published', 'archived'])
    expect(blogCategoryOptions().map((o) => o.value)).toContain('style_guide')
    expect(blogCommentStatusOptions().map((o) => o.value)).toContain('approved')
  })

  it('formatBlogDate/DateTime fall back to em-dash', () => {
    expect(formatBlogDate(undefined)).toBe('—')
    expect(formatBlogDateTime(undefined)).toBe('—')
    expect(formatBlogDate('bad')).toBe('—')
    expect(formatBlogDate('2025-01-01T00:00:00.000Z').length).toBeGreaterThan(2)
  })

  it('toBlogCategoryView derives tone and label', () => {
    const active = toBlogCategoryView({ id: 'c1', code: 'news', name: 'N', description: 'd', slug: 'n', postCount: 0, active: true, displayOrder: 1, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' })
    expect(active.tone).toBe('success')
    expect(active.statusLabel).toBe('Active')
    const inactive = toBlogCategoryView({ ...active, active: false })
    expect(inactive.tone).toBe('neutral')
    expect(inactive.statusLabel).toBe('Inactive')
  })

  it('toBlogPostView includes tone, label, category name, and live flags', () => {
    const p = { id: 'p1', slug: 'p1', title: 'T', excerpt: 'e', body: 'b', status: 'scheduled' as const, categoryCode: 'style_guide' as const, authorName: 'A', tags: [], readingTimeMinutes: 1, viewCount: 0, commentCount: 0, relatedSkus: [], featured: false, pinnedToTop: false, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', scheduledFor: '2099-01-01T00:00:00.000Z' }
    const v = toBlogPostView(p, (code) => code === 'style_guide' ? 'Style Guide' : 'Other')
    expect(v.tone).toBe('info')
    expect(v.statusLabel).toBe('Scheduled')
    expect(v.isScheduled).toBe(true)
    expect(v.isPublished).toBe(false)
    expect(v.categoryName).toBe('Style Guide')
  })

  it('toBlogCommentView maps tone, status label, and post title', () => {
    const c = { id: 'c1', commentNumber: 'CMT-000001', postId: 'p1', authorName: 'A', body: 'b', status: 'spam' as const, helpfulCount: 0, reportedCount: 0, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z' }
    const v = toBlogCommentView(c, (id) => id === 'p1' ? 'Post 1' : 'Other')
    expect(v.tone).toBe('danger')
    expect(v.statusLabel).toBe('Spam')
    expect(v.postTitle).toBe('Post 1')
  })

  it('filters: byStatus, byCategory, byCommentStatus', () => {
    const posts = buildBlogPosts(8)
    const cats = buildBlogCategories(4)
    const cmts = buildBlogComments(8)
    expect(filterBlogPostsByStatus(posts.map((p) => toBlogPostView(p, () => '')), 'all').length).toBe(8)
    expect(filterBlogPostsByStatus(posts.map((p) => toBlogPostView(p, () => '')), 'draft').length).toBeGreaterThan(0)
    expect(filterBlogPostsByCategory(posts.map((p) => toBlogPostView(p, () => '')), 'all').length).toBe(8)
    const cmtViews = cmts.map((c) => toBlogCommentView(c, () => 'p'))
    expect(filterBlogCommentsByStatus(cmtViews, 'all').length).toBe(8)
    void cats
  })

  it('sortBlogPostsByRecency sorts by publishedAt desc', () => {
    const posts = [
      toBlogPostView({ id: 'a', slug: 'a', title: 'A', excerpt: 'e', body: 'b', status: 'published', categoryCode: 'style_guide', authorName: 'a', tags: [], readingTimeMinutes: 1, viewCount: 0, commentCount: 0, relatedSkus: [], featured: false, pinnedToTop: false, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', publishedAt: '2025-01-02T00:00:00.000Z' }, () => ''),
      toBlogPostView({ id: 'b', slug: 'b', title: 'B', excerpt: 'e', body: 'b', status: 'published', categoryCode: 'style_guide', authorName: 'a', tags: [], readingTimeMinutes: 1, viewCount: 0, commentCount: 0, relatedSkus: [], featured: false, pinnedToTop: false, createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z', publishedAt: '2025-01-03T00:00:00.000Z' }, () => ''),
    ]
    expect(sortBlogPostsByRecency(posts).map((p) => p.id)).toEqual(['b', 'a'])
  })

  it('buildBlogAnalytics aggregates counts and tone', () => {
    const seed = buildBlogSeed()
    const posts = seed.posts.map((p) => toBlogPostView(p, (c) => seed.categories.find((x) => x.code === c)?.name ?? c))
    const cats = seed.categories.map(toBlogCategoryView)
    const cmts = seed.comments.map((c) => toBlogCommentView(c, (id) => seed.posts.find((p) => p.id === id)?.title ?? ''))
    const a = buildBlogAnalytics(posts, cats, cmts)
    expect(a.totalPosts).toBe(seed.posts.length)
    expect(a.totalComments).toBe(seed.comments.length)
    expect(a.publishedPosts).toBeGreaterThan(0)
    expect(a.postsByCategory.length).toBe(7)
    expect(a.summary).toContain('posts')
  })
})
