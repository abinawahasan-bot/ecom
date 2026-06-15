'use client'

import { create } from 'zustand'
import {
  createAnalyticsStore,
  getAnalyticsStats,
  listChannels,
  listDevices,
  listFunnels,
  listKpis,
  listTimeseries,
} from '@/lib/analytics'
import type { AnalyticsChannelBreakdown, AnalyticsDeviceBreakdown, AnalyticsFunnelStep, AnalyticsKpiPoint, AnalyticsStore, AnalyticsTimeseries } from '@/lib/analytics'
import { buildAnalyticsSummary, toChannelView, toDeviceView, toFunnelStepView, toKpiView, toTimeseriesView } from './analytics-types'
import type { AnalyticsChannelView, AnalyticsDeviceView, AnalyticsFunnelStepView, AnalyticsKpiView, AnalyticsSummary, AnalyticsTimeseriesView } from './analytics-types'

const STORAGE_KEY = 'meridian.analytics.v1'

interface InternalState { store: AnalyticsStore }
let _internal: InternalState | null = null
function internal(): InternalState {
  if (!_internal) _internal = { store: createAnalyticsStore() }
  return _internal
}

interface PersistedShape { kpis: AnalyticsKpiPoint[]; timeseries: AnalyticsTimeseries[]; channels: AnalyticsChannelBreakdown[]; devices: AnalyticsDeviceBreakdown[]; funnels: AnalyticsFunnelStep[] }

function persistHydrate(): AnalyticsStore {
  const store = createAnalyticsStore()
  if (typeof window === 'undefined') return store
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) return store
    const parsed = JSON.parse(raw) as Partial<PersistedShape>
    for (const k of parsed.kpis ?? []) store.kpis.set(k.id, k)
    for (const t of parsed.timeseries ?? []) store.timeseries.set(t.id, t)
    for (const c of parsed.channels ?? []) store.channels.set(c.id, c)
    for (const d of parsed.devices ?? []) store.devices.set(d.id, d)
    for (const f of parsed.funnels ?? []) store.funnels.set(f.id, f)
    store.sequence = (parsed.kpis ?? []).length
  } catch { return store }
  return store
}

function persistSave(store: AnalyticsStore): void {
  if (typeof window === 'undefined') return
  try {
    const payload: PersistedShape = {
      kpis: Array.from(store.kpis.values()),
      timeseries: Array.from(store.timeseries.values()),
      channels: Array.from(store.channels.values()),
      devices: Array.from(store.devices.values()),
      funnels: Array.from(store.funnels.values()),
    }
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
  } catch { void 0 }
}

export interface AnalyticsState {
  hydrated: boolean
  activeTab: 'kpis' | 'channels' | 'devices' | 'funnels' | 'timeseries'
  searchTerm: string
  periodFilter: 'all' | 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
  view: { kpis: AnalyticsKpiView[]; channels: AnalyticsChannelView[]; devices: AnalyticsDeviceView[]; funnels: AnalyticsFunnelStepView[]; timeseries: AnalyticsTimeseriesView[]; summary: AnalyticsSummary }
  hydrate: (seed?: PersistedShape) => void
  setActiveTab: (tab: AnalyticsState['activeTab']) => void
  setSearchTerm: (s: string) => void
  setPeriodFilter: (p: AnalyticsState['periodFilter']) => void
  reset: () => void
}

function rebuildView(): AnalyticsState['view'] {
  const store = internal().store
  const stats = getAnalyticsStats(store)
  const summary = buildAnalyticsSummary(stats)
  const totalRevenue = summary.totalRevenue
  const kpis = listKpis(store).map((k) => toKpiView(k, k.metric === 'revenue' || k.metric === 'avg_order_value'))
  const channels = listChannels(store).map((c) => toChannelView(c, totalRevenue))
  const devices = listDevices(store).map(toDeviceView)
  const funnels = listFunnels(store).map(toFunnelStepView)
  const timeseries = listTimeseries(store).map(toTimeseriesView)
  return { kpis, channels, devices, funnels, timeseries, summary }
}

export const useAnalyticsStore = create<AnalyticsState>((set) => ({
  hydrated: false,
  activeTab: 'kpis',
  searchTerm: '',
  periodFilter: 'all',
  view: { kpis: [], channels: [], devices: [], funnels: [], timeseries: [], summary: buildAnalyticsSummary({ totalKpis: 0, totalChannels: 0, totalDevices: 0, totalFunnelSteps: 0, totalRevenue: 0, totalOrders: 0, totalSessions: 0, avgOrderValue: 0, overallConversionRate: 0, topChannel: null }) },

  hydrate: (seed) => {
    const store = persistHydrate()
    if (seed !== undefined) {
      for (const k of seed.kpis) store.kpis.set(k.id, k)
      for (const t of seed.timeseries) store.timeseries.set(t.id, t)
      for (const c of seed.channels) store.channels.set(c.id, c)
      for (const d of seed.devices) store.devices.set(d.id, d)
      for (const f of seed.funnels) store.funnels.set(f.id, f)
      store.sequence = seed.kpis.length
      persistSave(store)
    }
    _internal = { store }
    set({ hydrated: true, view: rebuildView() })
  },

  setActiveTab: (tab) => set({ activeTab: tab }),
  setSearchTerm: (s) => set({ searchTerm: s }),
  setPeriodFilter: (p) => set({ periodFilter: p }),

  reset: () => {
    _internal = { store: createAnalyticsStore() }
    if (typeof window !== 'undefined') window.localStorage.removeItem(STORAGE_KEY)
    set({ hydrated: false, activeTab: 'kpis', searchTerm: '', periodFilter: 'all', view: rebuildView() })
  },
}))

export function _resetForTests(): void { _internal = null }
