import { describe, expect, it } from 'vitest'
import { toFaqItemView, toFaqCategoryView, buildFaqAnalytics, filterFaqItemsByStatus, filterFaqItemsByCategory, faqStatusOptions } from './faq-types'
import { buildFaqCategorySeed, buildFaqItemSeed } from './faq-test-fixtures'

describe('faq-types and helpers', () => {
  it('status options', () => {
    expect(faqStatusOptions().length).toBe(3)
    expect(faqStatusOptions().map((s) => s.value)).toEqual(['draft', 'published', 'archived'])
  })

  it('toFaqItemView maps tone, labels, helpful rate', () => {
    const cats = buildFaqCategorySeed()
    const items = buildFaqItemSeed()
    const cat = cats[0]!
    const v = toFaqItemView(items[0]!.item, cat)
    expect(v.tone).toBe('success')
    expect(v.statusLabel).toBe('Published')
    expect(v.categoryLabel).toBe(cat.label)
    expect(v.helpfulRate).toBeGreaterThan(0)
    expect(v.helpfulRateLabel).toMatch(/%/)
    expect(v.hasVotes).toBe(true)
  })

  it('toFaqItemView without votes', () => {
    const cats = buildFaqCategorySeed()
    const items = buildFaqItemSeed()
    const cat = cats[0]!
    const draft = items.find((e) => e.item.status === 'draft')
    expect(draft).toBeDefined()
    if (!draft) return
    const v = toFaqItemView(draft.item, cat)
    expect(v.hasVotes).toBe(false)
  })

  it('toFaqCategoryView preserves fields', () => {
    const cats = buildFaqCategorySeed()
    const v = toFaqCategoryView(cats[0]!)
    expect(v.code).toBe(cats[0]!.code)
    expect(v.isActive).toBe(true)
  })

  it('buildFaqAnalytics aggregates', () => {
    const cats = buildFaqCategorySeed()
    const items = buildFaqItemSeed()
    const cat = cats[0]!
    const views = items.map((e) => toFaqItemView(e.item, cat))
    const categories = cats.map((c) => toFaqCategoryView(c))
    const a = buildFaqAnalytics(views, categories, [], [], [], [])
    expect(a.totalItems).toBe(views.length)
    expect(a.published).toBeGreaterThan(0)
    expect(a.byCategory.length).toBe(categories.length)
    expect(a.byLocale.length).toBe(5)
    expect(a.summary).toContain('questions')
  })

  it('filters', () => {
    const cats = buildFaqCategorySeed()
    const items = buildFaqItemSeed()
    const cat = cats[0]!
    const views = items.map((e) => toFaqItemView(e.item, cat))
    expect(filterFaqItemsByStatus(views, 'all').length).toBe(views.length)
    expect(filterFaqItemsByStatus(views, 'published').length).toBeGreaterThan(0)
    expect(filterFaqItemsByCategory(views, 'all').length).toBe(views.length)
    expect(filterFaqItemsByCategory(views, cat.id).length).toBeGreaterThan(0)
  })
})
