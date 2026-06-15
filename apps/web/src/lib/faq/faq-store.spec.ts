import { describe, expect, it } from 'vitest'
import {
  appendFaqAudit,
  appendFaqSearchLog,
  createFaqStore,
  getFaqCategoryByCode,
  getFaqCategoryById,
  getFaqItemById,
  listAllFaqCategories,
  listAllFaqItems,
  listFaqCategoriesByParent,
  listFaqItemsByCategory,
  listFaqItemsByStatus,
  listPublishedFaqItems,
  listTopFaqItemsByHelpful,
  listTopFaqItemsByViews,
  listTopSearchTerms,
  listZeroResultSearches,
  nextFaqCategorySequence,
  nextFaqItemSequence,
} from './faq-store'
import type { FaqCategory, FaqItem } from './faq-types'

function item(overrides: Partial<FaqItem> = {}): FaqItem {
  return {
    id: 'i1', questionNumber: 'FAQ-000001', question: 'Q', answer: 'A',
    categoryId: 'c1', tags: [], status: 'published', locales: ['en'],
    authorEmail: 'a@b.co', viewCount: 0, helpfulCount: 0, notHelpfulCount: 0,
    relatedItemIds: [], searchKeywords: [],
    createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

function category(overrides: Partial<FaqCategory> = {}): FaqCategory {
  return {
    id: 'c1', code: 'shipping', label: 'Shipping', description: 'd',
    order: 0, isActive: true, itemCount: 0,
    createdAt: '2025-01-01T00:00:00.000Z', updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('faq-store', () => {
  it('createFaqStore empty', () => {
    const s = createFaqStore()
    expect(s.items.size).toBe(0)
    expect(s.categories.size).toBe(0)
    expect(s.sequence).toBe(0)
  })

  it('sequences', () => {
    const s = createFaqStore()
    expect(nextFaqItemSequence(s)).toBe(1)
    expect(nextFaqItemSequence(s)).toBe(2)
    expect(nextFaqCategorySequence(s)).toBe(1)
  })

  it('lookups', () => {
    const s = createFaqStore()
    s.items.set('a', item({ id: 'a' }))
    s.categories.set('k', category({ id: 'k' }))
    expect(getFaqItemById(s, 'a')?.question).toBe('Q')
    expect(getFaqItemById(s, 'nope')).toBeUndefined()
    expect(getFaqCategoryById(s, 'k')?.code).toBe('shipping')
    expect(getFaqCategoryByCode(s, 'shipping')?.id).toBe('k')
    expect(getFaqCategoryByCode(s, 'returns')).toBeUndefined()
  })

  it('listAllFaqItems sorts by updatedAt desc', () => {
    const s = createFaqStore()
    s.items.set('a', item({ id: 'a', updatedAt: '2025-01-01T00:00:00.000Z' }))
    s.items.set('b', item({ id: 'b', updatedAt: '2025-01-02T00:00:00.000Z' }))
    expect(listAllFaqItems(s).map((i) => i.id)).toEqual(['b', 'a'])
  })

  it('listAllFaqCategories sorts by order then label', () => {
    const s = createFaqStore()
    s.categories.set('a', category({ id: 'a', order: 1, label: 'Z' }))
    s.categories.set('b', category({ id: 'b', order: 1, label: 'A' }))
    s.categories.set('c', category({ id: 'c', order: 0, label: 'B' }))
    expect(listAllFaqCategories(s).map((c) => c.id)).toEqual(['c', 'b', 'a'])
  })

  it('listByStatus / listPublished / listByCategory / listByParent', () => {
    const s = createFaqStore()
    s.items.set('a', item({ id: 'a', status: 'published', categoryId: 'k' }))
    s.items.set('b', item({ id: 'b', status: 'draft' }))
    s.categories.set('p1', category({ id: 'p1', parentId: 'p0' }))
    s.categories.set('p2', category({ id: 'p2', parentId: 'p0' }))
    expect(listFaqItemsByStatus(s, 'published').length).toBe(1)
    expect(listPublishedFaqItems(s).length).toBe(1)
    expect(listFaqItemsByCategory(s, 'k').length).toBe(1)
    expect(listFaqCategoriesByParent(s, 'p0').length).toBe(2)
  })

  it('listTopFaqItemsByViews / Helpful', () => {
    const s = createFaqStore()
    s.items.set('a', item({ id: 'a', viewCount: 100 }))
    s.items.set('b', item({ id: 'b', viewCount: 50 }))
    expect(listTopFaqItemsByViews(s, 2).map((i) => i.id)).toEqual(['a', 'b'])
    s.items.set('c', item({ id: 'c', helpfulCount: 10, notHelpfulCount: 2 }))
    s.items.set('d', item({ id: 'd', helpfulCount: 5, notHelpfulCount: 5 }))
    const helpful = listTopFaqItemsByHelpful(s, 2)
    expect(helpful[0]?.id).toBe('c')
  })

  it('listTopSearchTerms / ZeroResultSearches', () => {
    const s = createFaqStore()
    appendFaqSearchLog(s, { term: 'shipping', resultCount: 0 })
    appendFaqSearchLog(s, { term: 'shipping', resultCount: 5 })
    appendFaqSearchLog(s, { term: 'returns', resultCount: 0 })
    appendFaqSearchLog(s, { term: 'returns', resultCount: 0 })
    expect(listTopSearchTerms(s, 5).map((t) => t.term)).toContain('shipping')
    const zr = listZeroResultSearches(s, 5)
    expect(zr.length).toBe(2)
    const counts = Object.fromEntries(zr.map((z) => [z.term, z.count]))
    expect(counts['returns']).toBe(2)
    expect(counts['shipping']).toBe(1)
    expect(zr[0]?.term).toBe('returns')
  })

  it('appendFaqAudit', () => {
    const s = createFaqStore()
    appendFaqAudit(s, 'faq.item_created', { id: 'x' })
    expect(s.auditLog.length).toBe(1)
  })
})
