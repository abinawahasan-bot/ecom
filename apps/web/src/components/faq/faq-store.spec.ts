import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { _resetForTests, useFaqStore } from './faq-store'
import { faqSampleSeed } from './faq-sample-data'

describe('useFaqStore', () => {
  beforeEach(() => { _resetForTests(); useFaqStore.getState().reset() })
  afterEach(() => { useFaqStore.getState().reset() })

  it('starts empty', () => {
    const s = useFaqStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.items).toEqual([])
    expect(s.view.categories).toEqual([])
  })

  it('hydrate populates view', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    const s = useFaqStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.items.length).toBe(faqSampleSeed.items.length)
    expect(s.view.categories.length).toBe(faqSampleSeed.categories.length)
  })

  it('tab, status, category, search, select', () => {
    const fn = useFaqStore.getState()
    fn.setActiveTab('analytics')
    expect(useFaqStore.getState().activeTab).toBe('analytics')
    fn.setStatusFilter('published')
    expect(useFaqStore.getState().statusFilter).toBe('published')
    fn.setCategoryFilter('c1')
    expect(useFaqStore.getState().categoryFilter).toBe('c1')
    fn.setSearchTerm('q')
    expect(useFaqStore.getState().searchTerm).toBe('q')
    fn.selectFaq('x')
    expect(useFaqStore.getState().selectedFaqId).toBe('x')
  })

  it('trackView and voteHelpful increment and update view', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    const i = useFaqStore.getState().view.items[0]
    expect(i).toBeDefined()
    if (!i) return
    const initialViews = i.viewCount
    const initialHelpful = i.helpfulCount
    const initialNotHelpful = i.notHelpfulCount
    useFaqStore.getState().trackView(i.id)
    useFaqStore.getState().voteHelpful(i.id, true)
    useFaqStore.getState().voteHelpful(i.id, false)
    const updated = useFaqStore.getState().view.items.find((x) => x.id === i.id)
    expect(updated?.viewCount).toBe(initialViews + 1)
    expect(updated?.helpfulCount).toBe(initialHelpful + 1)
    expect(updated?.notHelpfulCount).toBe(initialNotHelpful + 1)
  })

  it('track/vote on missing is a no-op', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    useFaqStore.getState().trackView('nope')
    useFaqStore.getState().voteHelpful('nope', true)
    expect(useFaqStore.getState().view.items.length).toBe(faqSampleSeed.items.length)
  })

  it('reset clears back to empty', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    useFaqStore.getState().reset()
    const s = useFaqStore.getState()
    expect(s.view.items).toEqual([])
    expect(s.view.analytics.totalItems).toBe(0)
    expect(s.activeTab).toBe('list')
    expect(s.statusFilter).toBe('all')
  })
})
