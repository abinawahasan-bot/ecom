'use client'

import { create } from 'zustand'
import { createFaqStore, listAllFaqCategories, listAllFaqItems, listTopSearchTerms, listZeroResultSearches } from '@/lib/faq'
import type { FaqCategory, FaqItem, FaqSearchLogEntry, FaqStore } from '@/lib/faq'
import { buildFaqAnalytics, toFaqCategoryView, toFaqItemView } from './faq-types'
import type { FaqAnalyticsView, FaqCategoryView, FaqItemView } from './faq-types'

const STORAGE_KEY = 'meridian.faq.v1'

interface InternalState { store: FaqStore }
let _internal: InternalState | null = null
function internal(): InternalState {
  if (!_internal) _internal = { store: createFaqStore() }
  return _internal
}

interface PersistedShape {
  items: FaqItem[]
  categories: FaqCategory[]
  searchLog: FaqSearchLogEntry[]
}

function persistHydrate(): FaqStore {
  const store = createFaqStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as Partial<PersistedShape>
    for (const c of parsed.categories ?? []) store.categories.set(c.id, c)
    for (const i of parsed.items ?? []) store.items.set(i.id, i)
    store.sequence = (parsed.items ?? []).length
    store.categorySequence = (parsed.categories ?? []).length
    store.searchLog = parsed.searchLog ?? []
  } catch { return store }
  return store
}

function persistSave(store: FaqStore): void {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedShape = {
      items: Array.from(store.items.values()),
      categories: Array.from(store.categories.values()),
      searchLog: store.searchLog,
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch { void 0 }
}

export interface FaqState {
  hydrated: boolean
  activeTab: 'list' | 'detail' | 'analytics'
  selectedFaqId: string | null
  statusFilter: 'all' | 'draft' | 'published' | 'archived'
  categoryFilter: string
  searchTerm: string
  view: { items: FaqItemView[]; categories: FaqCategoryView[]; analytics: FaqAnalyticsView }
  hydrate: (seed?: { categories: FaqCategory[]; items: FaqItem[] }) => void
  setActiveTab: (tab: FaqState['activeTab']) => void
  setStatusFilter: (s: FaqState['statusFilter']) => void
  setCategoryFilter: (id: string) => void
  setSearchTerm: (s: string) => void
  selectFaq: (id: string | null) => void
  trackView: (id: string) => void
  voteHelpful: (id: string, helpful: boolean) => void
  reset: () => void
}

function rebuildView(): { items: FaqItemView[]; categories: FaqCategoryView[]; analytics: FaqAnalyticsView } {
  const store = internal().store
  const categories = listAllFaqCategories(store).map((c) => toFaqCategoryView(c))
  const catById = new Map(listAllFaqCategories(store).map((c) => [c.id, c] as const))
  const items = listAllFaqItems(store).map((i) => toFaqItemView(i, catById.get(i.categoryId)))
  const topViewed = listAllFaqItems(store).slice().sort((a, b) => b.viewCount - a.viewCount).slice(0, 5)
  const topHelpful = listAllFaqItems(store)
    .filter((i) => i.helpfulCount + i.notHelpfulCount > 0)
    .sort((a, b) => b.helpfulCount / Math.max(1, b.helpfulCount + b.notHelpfulCount) - a.helpfulCount / Math.max(1, a.helpfulCount + a.notHelpfulCount))
    .slice(0, 5)
  const analytics = buildFaqAnalytics(
    items, categories,
    topViewed.map((i) => toFaqItemView(i, catById.get(i.categoryId))),
    topHelpful.map((i) => toFaqItemView(i, catById.get(i.categoryId))),
    listZeroResultSearches(store, 5),
    listTopSearchTerms(store, 5),
  )
  analytics.topViewed = topViewed.map((i) => toFaqItemView(i, catById.get(i.categoryId)))
  analytics.topHelpful = topHelpful.map((i) => toFaqItemView(i, catById.get(i.categoryId)))
  return { items, categories, analytics }
}

export const useFaqStore = create<FaqState>((set) => ({
  hydrated: false,
  activeTab: 'list',
  selectedFaqId: null,
  statusFilter: 'all',
  categoryFilter: 'all',
  searchTerm: '',
  view: { items: [], categories: [], analytics: buildFaqAnalytics([], [], [], [], [], []) },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const c of seed.categories) store.categories.set(c.id, c)
      for (const i of seed.items) store.items.set(i.id, i)
      store.categorySequence = seed.categories.length
      store.sequence = seed.items.length
      persistSave(store)
    }
    _internal = { store }
    set({ hydrated: true, view: rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setCategoryFilter: (id) => set({ categoryFilter: id }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  selectFaq: (id) => set({ selectedFaqId: id }),

  trackView: (id) => {
    const i = internal().store.items.get(id)
    if (!i) return
    i.viewCount += 1
    i.updatedAt = new Date().toISOString()
    internal().store.items.set(id, i)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  voteHelpful: (id, helpful) => {
    const i = internal().store.items.get(id)
    if (!i) return
    if (helpful) i.helpfulCount += 1
    else i.notHelpfulCount += 1
    i.updatedAt = new Date().toISOString()
    internal().store.items.set(id, i)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  reset: () => {
    _internal = { store: createFaqStore() }
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({
      hydrated: false, activeTab: 'list', selectedFaqId: null,
      statusFilter: 'all', categoryFilter: 'all', searchTerm: '',
      view: { items: [], categories: [], analytics: buildFaqAnalytics([], [], [], [], [], []) },
    })
  },
}))

export function _resetForTests(): void {
  _internal = null
}
