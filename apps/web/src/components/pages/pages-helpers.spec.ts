import { describe, expect, it } from 'vitest'
import {
  toStaticPageView,
  toStaticPageSectionView,
  buildStaticPageAnalytics,
  filterPagesByStatus,
  filterPagesByTemplate,
  pageStatusOptions,
  pageTemplateOptions,
} from './pages-types'
import { buildStaticPageSeed, buildStaticPage, buildStaticPageSection } from './pages-test-fixtures'

describe('pages-types and helpers', () => {
  it('pageStatusOptions and pageTemplateOptions', () => {
    expect(pageStatusOptions().length).toBe(3)
    expect(pageTemplateOptions().length).toBe(18)
  })

  it('toStaticPageSectionView maps fields', () => {
    const s = buildStaticPageSection({ type: 'hero', title: 'H', body: 'Body', order: 1, ctaLabel: 'Click', ctaUrl: '/x' })
    const v = toStaticPageSectionView(s)
    expect(v.type).toBe('hero')
    expect(v.typeLabel).toBe('Hero')
    expect(v.hasCta).toBe(true)
    expect(v.hasMedia).toBe(false)
    expect(v.bodyPreview.length).toBeGreaterThan(0)
  })

  it('toStaticPageView maps all fields and computed booleans', () => {
    const p = buildStaticPage({ status: 'published', availableLocales: ['en', 'es', 'fr'], relatedPageIds: ['r1'], sections: [buildStaticPageSection()] })
    const v = toStaticPageView(p)
    expect(v.statusLabel).toBe('Published')
    expect(v.tone).toBe('success')
    expect(v.isPublished).toBe(true)
    expect(v.isMultilingual).toBe(true)
    expect(v.hasRelated).toBe(true)
    expect(v.contentWordCount).toBeGreaterThan(0)
    expect(v.readingTimeLabel).toContain('min read')
    expect(v.publishedAtLabel).toBe('—')
  })

  it('toStaticPageView archived status', () => {
    const v = toStaticPageView(buildStaticPage({ status: 'archived' }))
    expect(v.tone).toBe('neutral')
    expect(v.isArchived).toBe(true)
  })

  it('buildStaticPageAnalytics aggregates', () => {
    const seed = buildStaticPageSeed()
    const views = seed.map(toStaticPageView)
    const a = buildStaticPageAnalytics(views)
    expect(a.total).toBe(seed.length)
    expect(a.published + a.draft + a.archived).toBe(a.total)
    expect(a.byTemplate.length).toBe(18)
    expect(a.byStatus.length).toBe(3)
    expect(a.summary).toContain('pages')
  })

  it('filters', () => {
    const seed = buildStaticPageSeed()
    const views = seed.map(toStaticPageView)
    expect(filterPagesByStatus(views, 'all').length).toBe(views.length)
    expect(filterPagesByStatus(views, 'published').length).toBeGreaterThan(0)
    expect(filterPagesByTemplate(views, 'all').length).toBe(views.length)
    expect(filterPagesByTemplate(views, 'about').length).toBe(1)
  })
})
