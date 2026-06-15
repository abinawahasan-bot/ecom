'use client'

import { create } from 'zustand'
import { createCampaignStore, listAllCampaigns } from '@/lib/campaign'
import type { Campaign, CampaignStore } from '@/lib/campaign'
import { buildCampaignAnalytics, toCampaignView } from './campaign-types'
import type { CampaignAnalyticsView, CampaignView } from './campaign-types'

const STORAGE_KEY = 'meridian.campaign.v1'
const NOW = '2025-06-01T00:00:00.000Z'

interface InternalState { store: CampaignStore }
let _internal: InternalState | null = null
function internal(): InternalState {
  if (!_internal) _internal = { store: createCampaignStore() }
  return _internal
}

function persistHydrate(): CampaignStore {
  const store = createCampaignStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as { campaigns?: Campaign[] }
    for (const c of parsed.campaigns ?? []) store.campaigns.set(c.id, c)
    store.sequence = (parsed.campaigns ?? []).length
  } catch { return store }
  return store
}

function persistSave(store: CampaignStore): void {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ campaigns: Array.from(store.campaigns.values()) }))
  } catch { void 0 }
}

export interface CampaignState {
  hydrated: boolean
  activeTab: 'list' | 'analytics' | 'detail'
  selectedCampaignId: string | null
  statusFilter: 'all' | 'planning' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled' | 'archived'
  channelFilter: 'all' | 'email' | 'push' | 'sms' | 'social' | 'in_app' | 'web' | 'retargeting' | 'affiliate' | 'influencer'
  goalFilter: 'all' | 'awareness' | 'engagement' | 'conversion' | 'retention' | 'reactivation' | 'education'
  searchTerm: string
  view: { campaigns: CampaignView[]; analytics: CampaignAnalyticsView }
  hydrate: (seed?: Campaign[]) => void
  setActiveTab: (tab: CampaignState['activeTab']) => void
  setStatusFilter: (s: CampaignState['statusFilter']) => void
  setChannelFilter: (c: CampaignState['channelFilter']) => void
  setGoalFilter: (g: CampaignState['goalFilter']) => void
  setSearchTerm: (s: string) => void
  selectCampaign: (id: string | null) => void
  trackImpression: (id: string, n?: number) => void
  trackClick: (id: string) => void
  trackConversion: (id: string, revenueCents?: number) => void
  trackSpend: (id: string, cents: number) => void
  reset: () => void
}

function rebuildView(): { campaigns: CampaignView[]; analytics: CampaignAnalyticsView } {
  const store = internal().store
  const campaigns = listAllCampaigns(store).map((c) => toCampaignView(c, NOW))
  const analytics = buildCampaignAnalytics(campaigns, NOW)
  return { campaigns, analytics }
}

export const useCampaignStore = create<CampaignState>((set) => ({
  hydrated: false,
  activeTab: 'list',
  selectedCampaignId: null,
  statusFilter: 'all',
  channelFilter: 'all',
  goalFilter: 'all',
  searchTerm: '',
  view: { campaigns: [], analytics: buildCampaignAnalytics([], NOW) },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const c of seed) store.campaigns.set(c.id, c)
      store.sequence = seed.length
      persistSave(store)
    }
    _internal = { store }
    set({ hydrated: true, view: rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setStatusFilter: (s) => set({ statusFilter: s }),
  setChannelFilter: (c) => set({ channelFilter: c }),
  setGoalFilter: (g) => set({ goalFilter: g }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  selectCampaign: (id) => set({ selectedCampaignId: id }),

  trackImpression: (id, n) => {
    const c = internal().store.campaigns.get(id)
    if (!c) return
    const inc = n ?? 1
    c.kpis.impressions += inc
    c.kpis.reach += inc
    c.updatedAt = new Date().toISOString()
    internal().store.campaigns.set(id, c)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackClick: (id) => {
    const c = internal().store.campaigns.get(id)
    if (!c) return
    c.kpis.clicks += 1
    c.updatedAt = new Date().toISOString()
    internal().store.campaigns.set(id, c)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackConversion: (id, revenueCents) => {
    const c = internal().store.campaigns.get(id)
    if (!c) return
    c.kpis.conversions += 1
    c.kpis.revenueCents += revenueCents ?? 0
    c.updatedAt = new Date().toISOString()
    internal().store.campaigns.set(id, c)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  trackSpend: (id, cents) => {
    const c = internal().store.campaigns.get(id)
    if (!c) return
    c.spentCents += cents
    c.updatedAt = new Date().toISOString()
    internal().store.campaigns.set(id, c)
    persistSave(internal().store)
    set({ view: rebuildView() })
  },
  reset: () => {
    _internal = { store: createCampaignStore() }
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({
      hydrated: false, activeTab: 'list', selectedCampaignId: null,
      statusFilter: 'all', channelFilter: 'all', goalFilter: 'all', searchTerm: '',
      view: { campaigns: [], analytics: buildCampaignAnalytics([], NOW) },
    })
  },
}))

export function _resetForTests(): void {
  _internal = null
}
