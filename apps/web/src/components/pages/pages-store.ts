'use client'

import { create } from 'zustand'
import {
  createPagesStore,
  listAllStaticPages,
  listNavigationPages,
  listTopStaticPagesByViews,
} from '@/lib/pages'
import type { StaticPage, StaticPageStore } from '@/lib/pages'
import { buildStaticPageAnalytics, toStaticPageView } from './pages-types'
import type { StaticPageAnalyticsView, StaticPageView } from './pages-types'

const STORAGE_KEY = 'meridian.pages.v1'

interface InternalState { store: StaticPageStore }
let _internal: InternalState | null = null
function internal(): InternalState {
  if (!_internal) _internal = { store: createPagesStore() }
  return _internal
}

interface PersistedShape { pages: StaticPage[] }

function persistHydrate(): StaticPageStore {
  const store = createPagesStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as Partial<PersistedShape>
    for (const p of parsed.pages ?? []) store.pages.set(p.id, p)
    store.sequence = (parsed.pages ?? []).length
  } catch { return store }
  return store
}

function persistSave(store: StaticPageStore): void {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedShape = { pages: Array.from(store.pages.values()) }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch { void 0 }
}

function rebuildView(): { pages: StaticPageView[]; analytics: StaticPageAnalyticsView; navigationPages: StaticPageView[]; topViewed: StaticPageView[] } {
  const store = internal().store
  const all = listAllStaticPages(store)
  const pages = all.map((p) => toStaticPageView(p))
  const analytics = buildStaticPageAnalytics(pages)
  const navigationPages = listNavigationPages(store).map((p) => toStaticPageView(p))
  const topViewed = listTopStaticPagesByViews(store, 5).map((p) => toStaticPageView(p))
  analytics.topViewed = topViewed
  return { pages, analytics, navigationPages, topViewed }
}

export interface PagesState {
  hydrated: boolean
  activeTab: 'list' | 'detail' | 'analytics' | 'navigation'
  selectedPageId: string | null
  statusFilter: 'all' | 'draft' | 'published' | 'archived'
  templateFilter: string
  searchTerm: string
  view: { pages: StaticPageView[]; analytics: StaticPageAnalyticsView; navigationPages: StaticPageView[]; topViewed: StaticPageView[] }
  hydrate: (seed?: { pages: StaticPage[] }) => void
  setActiveTab: (tab: PagesState['activeTab']) => void
  setStatusFilter: (s: PagesState['statusFilter']) => void
  setTemplateFilter: (t: string) => void
  setSearchTerm: (s: string) => void
  selectPage: (id: string | null) => void
  trackView: (id: string) => void
  trackShare: (id: string) => void
  reset: () => void
}

export const usePagesStore = create<PagesState>((set) => ({
  hydrated: false,
  activeTab: 'list',
  selectedPageId: null,
  statusFilter: 'all',
  templateFilter: 'all',
  searchTerm: '',
  view: { pages: [], analytics: buildStaticPageAnalytics([]), navigationPages: [], topViewed: [] },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const p of seed.pages) store.pages.set(p.id, p)
      store.sequence = seed.pages.length
      persistSave(store)
    }
    _internal = { store }
    set({ hydrated: true, view: rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setTemplateFilter: (t) => set({ templateFilter: t }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  selectPage: (id) => set({ selectedPageId: id }),

  trackView: (id) => {
    const p = internal().store.pages.get(id)
    if (!p) return
    p.viewCount += 1
    p.updatedAt = new Date().toISOString()
    internal().store.pages.set(id, p)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackShare: (id) => {
    const p = internal().store.pages.get(id)
    if (!p) return
    p.shareCount += 1
    p.updatedAt = new Date().toISOString()
    internal().store.pages.set(id, p)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  reset: () => {
    _internal = { store: createPagesStore() }
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({
      hydrated: false, activeTab: 'list', selectedPageId: null,
      statusFilter: 'all', templateFilter: 'all', searchTerm: '',
      view: { pages: [], analytics: buildStaticPageAnalytics([]), navigationPages: [], topViewed: [] },
    })
  },
}))

export function _resetForTests(): void { _internal = null }
