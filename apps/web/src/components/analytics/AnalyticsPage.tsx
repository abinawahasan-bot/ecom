'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { AnalyticsChannelTable, AnalyticsDeviceTable, AnalyticsFunnelPanel, AnalyticsSummaryPanel, AnalyticsTimeseriesTable } from './AnalyticsPanels'
import { AnalyticsKpiGrid } from './AnalyticsKpiGrid'
import { AnalyticsTabBar } from './AnalyticsTabBar'
import { useAnalyticsStore } from './analytics-store'
import type { AnalyticsTabDescriptor } from './AnalyticsTabBar'

export function AnalyticsPage(): JSX.Element {
  const view = useAnalyticsStore((s) => s.view)
  const activeTab = useAnalyticsStore((s) => s.activeTab)
  const setActiveTab = useAnalyticsStore((s) => s.setActiveTab)
  const searchTerm = useAnalyticsStore((s) => s.searchTerm)
  const setSearchTerm = useAnalyticsStore((s) => s.setSearchTerm)
  const periodFilter = useAnalyticsStore((s) => s.periodFilter)
  const setPeriodFilter = useAnalyticsStore((s) => s.setPeriodFilter)

  const tabs = useMemo<AnalyticsTabDescriptor[]>(() => [
    { key: 'kpis', label: 'KPIs', description: 'Headline metrics with deltas', badge: view.kpis.length },
    { key: 'channels', label: 'Channels', description: 'Acquisition mix', badge: view.channels.length },
    { key: 'devices', label: 'Devices', description: 'Desktop / mobile / tablet', badge: view.devices.length },
    { key: 'funnels', label: 'Funnels', description: 'Conversion drop-off', badge: view.funnels.length },
    { key: 'timeseries', label: 'Time series', description: 'Daily / weekly trends', badge: view.timeseries.length },
  ], [view.kpis.length, view.channels.length, view.devices.length, view.funnels.length, view.timeseries.length])

  const filteredKpis = useMemo(() => {
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return view.kpis
    return view.kpis.filter((k) => k.metricLabel.toLowerCase().includes(term))
  }, [view.kpis, searchTerm])

  const filteredTimeseries = useMemo(() => {
    if (periodFilter === 'all') return view.timeseries
    return view.timeseries.filter((t) => t.period === periodFilter)
  }, [view.timeseries, periodFilter])

  return (
    <div className="flex flex-col gap-4" data-testid="analytics-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">Analytics</h1>
        <p className="text-sm text-stone-500">Real-time KPIs, channel mix, device split, conversion funnels, and daily time series for the MERIDIAN storefront.</p>
      </header>
      <AnalyticsSummaryPanel summary={view.summary} />
      <div className="flex flex-wrap items-center gap-2 rounded-md border border-stone-200 bg-white p-3">
        <label className="text-xs font-medium text-stone-600" htmlFor="analytics-search">Search KPIs</label>
        <input id="analytics-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Filter KPIs by metric name…" className="flex-1 rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="analytics-search-input" />
        <label className="text-xs font-medium text-stone-600">Period</label>
        <select value={periodFilter} onChange={(e) => setPeriodFilter(e.target.value as 'all' | 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="analytics-period-filter">
          <option value="all">All</option>
          <option value="day">Day</option>
          <option value="week">Week</option>
          <option value="month">Month</option>
          <option value="quarter">Quarter</option>
          <option value="year">Year</option>
        </select>
      </div>
      <AnalyticsTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'kpis' ? <AnalyticsKpiGrid kpis={filteredKpis} /> : null}
      {activeTab === 'channels' ? <AnalyticsChannelTable channels={view.channels} /> : null}
      {activeTab === 'devices' ? <AnalyticsDeviceTable devices={view.devices} /> : null}
      {activeTab === 'funnels' ? <AnalyticsFunnelPanel funnels={view.funnels} /> : null}
      {activeTab === 'timeseries' ? <AnalyticsTimeseriesTable timeseries={filteredTimeseries} /> : null}
    </div>
  )
}
