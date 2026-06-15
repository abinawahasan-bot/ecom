import { describe, expect, it } from 'vitest'
import { createFaqCategory, createFaqItem, deleteFaqCategory, deleteFaqItem, publishFaqItem, searchFaqItems, trackFaqView, unpublishFaqItem, updateFaqCategory, updateFaqItem, voteFaqHelpful, archiveFaqItem, getFaqStats } from './faq-service'
import { createFaqStore, getFaqItemById } from './faq-store'

function makeCategory(store: ReturnType<typeof createFaqStore>, overrides: Partial<{ code: string; label: string; description: string }> = {}): ReturnType<typeof createFaqCategory> {
  return createFaqCategory(store, { code: overrides.code ?? 'shipping', label: overrides.label ?? 'Shipping', description: overrides.description ?? 'Shipping questions' })
}

describe('faq-service: categories', () => {
  it('createFaqCategory validates and persists', () => {
    const s = createFaqStore()
    const c = makeCategory(s, { code: 'returns' })
    expect(c.code).toBe('returns')
    expect(s.categories.size).toBe(1)
  })
  it('createFaqCategory rejects invalid', () => {
    const s = createFaqStore()
    expect(() => makeCategory(s, { code: '' })).toThrow(/required/i)
    expect(() => makeCategory(s, { code: 'BAD' })).toThrow(/lowercase/i)
    expect(() => makeCategory(s, { label: '' })).toThrow(/required/i)
    expect(() => makeCategory(s, { description: '' })).toThrow(/required/i)
  })
  it('createFaqCategory rejects duplicate code', () => {
    const s = createFaqStore()
    makeCategory(s, { code: 'shipping' })
    expect(() => makeCategory(s, { code: 'shipping' })).toThrow(/exists/i)
  })
  it('updateFaqCategory merges and validates', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const u = updateFaqCategory(s, c.id, { label: 'Updated' })
    expect(u.label).toBe('Updated')
  })
  it('updateFaqCategory 404', () => {
    const s = createFaqStore()
    expect(() => updateFaqCategory(s, 'nope', { label: 'X' })).toThrow(/not found/i)
  })
  it('deleteFaqCategory removes or 409s when items present', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })
    expect(() => deleteFaqCategory(s, c.id)).toThrow(/items/i)
    deleteFaqItem(s, i.id)
    deleteFaqCategory(s, c.id)
    expect(s.categories.size).toBe(0)
  })
})

describe('faq-service: items CRUD', () => {
  it('createFaqItem validates and persists', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'How do I return?', answer: 'Visit our returns page.', categoryId: c.id, authorEmail: 'a@b.co' })
    expect(i.questionNumber).toBe('FAQ-000001')
    expect(i.status).toBe('draft')
    expect(i.viewCount).toBe(0)
  })
  it('createFaqItem rejects invalid', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    expect(() => createFaqItem(s, { question: '', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })).toThrow(/required/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: '', categoryId: c.id, authorEmail: 'a@b.co' })).toThrow(/required/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: 'A', categoryId: 'nope', authorEmail: 'a@b.co' })).toThrow(/not found/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'bad' })).toThrow(/email/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co', tags: new Array(30).fill('t') })).toThrow(/tags/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co', locales: ['xx' as 'en'] })).toThrow(/locale/i)
    expect(() => createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co', question: '', answer: 'A' })).toThrow(/required/i)
  })
  it('updateFaqItem merges and updates category count', () => {
    const s = createFaqStore()
    const c1 = makeCategory(s, { code: 'shipping' })
    const c2 = makeCategory(s, { code: 'returns' })
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c1.id, authorEmail: 'a@b.co' })
    expect(c1.itemCount).toBe(1)
    const u = updateFaqItem(s, i.id, { categoryId: c2.id, answer: 'Updated' })
    expect(u.answer).toBe('Updated')
    expect(u.categoryId).toBe(c2.id)
    expect(c1.itemCount).toBe(0)
    expect(c2.itemCount).toBe(1)
  })
  it('updateFaqItem 404', () => {
    const s = createFaqStore()
    expect(() => updateFaqItem(s, 'nope', { answer: 'X' })).toThrow(/not found/i)
  })
  it('deleteFaqItem removes', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })
    deleteFaqItem(s, i.id)
    expect(getFaqItemById(s, i.id)).toBeUndefined()
    expect(() => deleteFaqItem(s, 'nope')).toThrow(/not found/i)
  })
})

describe('faq-service: state transitions', () => {
  it('publish/unpublish/archive', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })
    expect(publishFaqItem(s, i.id).status).toBe('published')
    expect(unpublishFaqItem(s, i.id).status).toBe('draft')
    expect(archiveFaqItem(s, i.id).status).toBe('archived')
  })
  it('cannot publish from archived', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co', status: 'archived' })
    expect(() => publishFaqItem(s, i.id)).toThrow(/transition/i)
  })
})

describe('faq-service: tracking & search & stats', () => {
  it('trackFaqView increments and 404s', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })
    expect(trackFaqView(s, i.id).viewCount).toBe(1)
    expect(() => trackFaqView(s, 'nope')).toThrow(/not found/i)
  })
  it('voteFaqHelpful increments helpful/notHelpful', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    const i = createFaqItem(s, { question: 'Q', answer: 'A', categoryId: c.id, authorEmail: 'a@b.co' })
    expect(voteFaqHelpful(s, i.id, true).helpfulCount).toBe(1)
    expect(voteFaqHelpful(s, i.id, false).notHelpfulCount).toBe(1)
  })
  it('searchFaqItems returns matches and logs', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    createFaqItem(s, { question: 'How do I return?', answer: 'Visit our returns page.', categoryId: c.id, authorEmail: 'a@b.co', status: 'published' })
    createFaqItem(s, { question: 'Shipping time?', answer: 'Standard is 3-5 days.', categoryId: c.id, authorEmail: 'a@b.co', status: 'published' })
    expect(searchFaqItems(s, 'return').length).toBe(1)
    expect(searchFaqItems(s, 'nothing-here').length).toBe(0)
    expect(s.searchLog.length).toBe(2)
  })
  it('getFaqStats aggregates', () => {
    const s = createFaqStore()
    const c = makeCategory(s)
    createFaqItem(s, { question: 'Q1', answer: 'A1', categoryId: c.id, authorEmail: 'a@b.co', status: 'published' })
    createFaqItem(s, { question: 'Q2', answer: 'A2', categoryId: c.id, authorEmail: 'a@b.co', status: 'draft' })
    const stats = getFaqStats(s)
    expect(stats.totalItems).toBe(2)
    expect(stats.published).toBe(1)
    expect(stats.draft).toBe(1)
    expect(stats.activeCategories).toBe(1)
  })
})
