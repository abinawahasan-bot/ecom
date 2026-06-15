import { describe, expect, it } from 'vitest'
import { BLOG_CONFIG } from './blog-config'

describe('BLOG_CONFIG', () => {
  it('exposes reading-time and content limits', () => {
    expect(BLOG_CONFIG.defaultReadingTimePerWords).toBe(200)
    expect(BLOG_CONFIG.maxTitleLength).toBeGreaterThan(0)
    expect(BLOG_CONFIG.maxExcerptLength).toBeGreaterThan(0)
    expect(BLOG_CONFIG.maxBodyLength).toBeGreaterThan(0)
    expect(BLOG_CONFIG.maxTagsPerPost).toBeGreaterThan(0)
    expect(BLOG_CONFIG.maxRelatedSkusPerPost).toBeGreaterThan(0)
  })

  it('classifies valid categories', () => {
    for (const c of ['style_guide', 'sustainability', 'product_spotlight', 'behind_the_scenes', 'lookbook', 'news', 'interview']) {
      expect(BLOG_CONFIG.isValidCategory(c)).toBe(true)
    }
  })

  it('rejects invalid categories', () => {
    expect(BLOG_CONFIG.isValidCategory('random')).toBe(false)
    expect(BLOG_CONFIG.isValidCategory('news2')).toBe(false)
  })

  it('classifies valid statuses', () => {
    for (const s of ['draft', 'scheduled', 'published', 'archived']) {
      expect(BLOG_CONFIG.isValidStatus(s)).toBe(true)
    }
  })

  it('rejects invalid statuses', () => {
    expect(BLOG_CONFIG.isValidStatus('pending')).toBe(false)
    expect(BLOG_CONFIG.isValidStatus('approved')).toBe(false)
  })
})
