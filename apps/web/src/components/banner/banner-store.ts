'use client'

import { create } from 'zustand'
import { createBannerStore, listAllBanners } from '@/lib/banner'
import type { Banner, BannerStore } from '@/lib/banner'
import { buildBannerAnalytics, toBannerView } from './banner-types'
import type { BannerAnalyticsView, BannerView } from './banner-types'

const STORAGE_KEY = 'meridian.banner.v1'
const NOW = '2025-06-01T00:00:00.000Z'

interface InternalState { store: BannerStore }
let _internal: InternalState | null = null
function internal(): InternalState {
  if (!_internal) _internal = { store: createBannerStore() }
  return _internal
}

function persistHydrate(): BannerStore {
  const store = createBannerStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as { banners?: Banner[] }
    for (const b of parsed.banners ?? []) store.banners.set(b.id, b)
    store.sequence = (parsed.banners ?? []).length
  } catch { return store }
  return store
}

function persistSave(store: BannerStore): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ banners: Array.from(store.banners.values()) }))
  } catch { void 0 }
}

export interface BannerState {
  hydrated: boolean
  activeTab: 'list' | 'analytics' | 'preview'
  selectedBannerId: string | null
  statusFilter: 'all' | 'draft' | 'scheduled' | 'active' | 'paused' | 'expired' | 'archived'
  placementFilter: 'all' | 'homepage_hero' | 'homepage_secondary' | 'category_top' | 'cart_promo' | 'checkout_promo' | 'product_detail_promo' | 'search_top' | 'sidebar' | 'footer_promo' | 'header_announcement'
  searchTerm: string
  view: { banners: BannerView[]; analytics: BannerAnalyticsView }
  hydrate: (seed?: Banner[]) => void
  setActiveTab: (tab: BannerState['activeTab']) => void
  setStatusFilter: (s: BannerState['statusFilter']) => void
  setPlacementFilter: (p: BannerState['placementFilter']) => void
  setSearchTerm: (s: string) => void
  selectBanner: (id: string | null) => void
  trackView: (id: string) => void
  trackClick: (id: string) => void
  trackConversion: (id: string) => void
  reset: () => void
}

function rebuildView(): { banners: BannerView[]; analytics: BannerAnalyticsView } {
  const store = internal().store
  const banners = listAllBanners(store).map((b) => toBannerView(b, NOW))
  const analytics = buildBannerAnalytics(banners, NOW)
  return { banners, analytics }
}

export const useBannerStore = create<BannerState>((set) => ({
  hydrated: false,
  activeTab: 'list',
  selectedBannerId: null,
  statusFilter: 'all',
  placementFilter: 'all',
  searchTerm: '',
  view: { banners: [], analytics: buildBannerAnalytics([], NOW) },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const b of seed) store.banners.set(b.id, b)
      store.sequence = seed.length
      persistSave(store)
    }
    _internal = { store }
    set({ hydrated: true, view: rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setPlacementFilter: (p) => set({ placementFilter: p }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  selectBanner: (id) => set({ selectedBannerId: id }),

  trackView: (id) => {
    const b = internal().store.banners.get(id)
    if (!b) return
    b.viewCount += 1
    b.updatedAt = new Date().toISOString()
    internal().store.banners.set(id, b)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackClick: (id) => {
    const b = internal().store.banners.get(id)
    if (!b) return
    b.clickCount += 1
    b.updatedAt = new Date().toISOString()
    internal().store.banners.set(id, b)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackConversion: (id) => {
    const b = internal().store.banners.get(id)
    if (!b) return
    b.conversionCount += 1
    b.updatedAt = new Date().toISOString()
    internal().store.banners.set(id, b)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  reset: () => {
    _internal = { store: createBannerStore() }
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({ hydrated: false, activeTab: 'list', selectedBannerId: null, statusFilter: 'all', placementFilter: 'all', searchTerm: '', view: { banners: [], analytics: buildBannerAnalytics([], NOW) } })
  },
}))

export function _resetForTests(): void {
  _internal = null
}
