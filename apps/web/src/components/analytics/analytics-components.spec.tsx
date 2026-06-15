import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useAnalyticsStore } from './analytics-store'
import { analyticsSampleSeed } from './analytics-sample-data'
import { AnalyticsKpiCard } from './AnalyticsKpiCard'
import { AnalyticsKpiGrid } from './AnalyticsKpiGrid'
import { AnalyticsChannelTable, AnalyticsDeviceTable, AnalyticsFunnelPanel, AnalyticsSummaryPanel, AnalyticsTimeseriesTable } from './AnalyticsPanels'
import { AnalyticsTabBar } from './AnalyticsTabBar'
import { AnalyticsPage } from './AnalyticsPage'
import { ToneBadge } from './ToneBadge'
import { buildAnalyticsSummary, toDeviceView, toFunnelStepView, toKpiView, toTimeseriesView } from './analytics-types'

beforeEach(() => { _resetForTests(); useAnalyticsStore.getState().reset() })
afterEach(() => { useAnalyticsStore.getState().reset() })

describe('analytics components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('AnalyticsKpiCard renders', () => {
    const v = toKpiView(analyticsSampleSeed.kpis[0]!, true)
    render(<AnalyticsKpiCard kpi={v} />)
    expect(screen.getByTestId('kpi-value').textContent).toContain('$1,280,000')
  })

  it('AnalyticsKpiGrid empty + populated', () => {
    const { rerender } = render(<AnalyticsKpiGrid kpis={[]} />)
    expect(screen.getByTestId('empty-kpis')).toBeTruthy()
    rerender(<AnalyticsKpiGrid kpis={analyticsSampleSeed.kpis.map((k) => toKpiView(k, true))} />)
    expect(screen.getByTestId('analytics-kpi-grid')).toBeTruthy()
  })

  it('AnalyticsChannelTable renders', () => {
    render(<AnalyticsChannelTable channels={[]} />)
    expect(screen.getByTestId('empty-channels')).toBeTruthy()
  })

  it('AnalyticsDeviceTable renders', () => {
    render(<AnalyticsDeviceTable devices={analyticsSampleSeed.devices.map(toDeviceView)} />)
    expect(screen.getByTestId('analytics-device-table')).toBeTruthy()
  })

  it('AnalyticsFunnelPanel renders steps', () => {
    render(<AnalyticsFunnelPanel funnels={analyticsSampleSeed.funnels.map(toFunnelStepView)} />)
    expect(screen.getAllByTestId('analytics-funnel-step').length).toBe(5)
  })

  it('AnalyticsTimeseriesTable renders', () => {
    render(<AnalyticsTimeseriesTable timeseries={analyticsSampleSeed.timeseries.slice(0, 5).map(toTimeseriesView)} />)
    expect(screen.getByTestId('analytics-timeseries-table')).toBeTruthy()
  })

  it('AnalyticsSummaryPanel renders', () => {
    const a = buildAnalyticsSummary({ totalKpis: 8, totalChannels: 7, totalDevices: 3, totalFunnelSteps: 5, totalRevenue: 1_280_000, totalOrders: 8420, totalSessions: 412_000, avgOrderValue: 152, overallConversionRate: 0.0204, topChannel: 'organic' })
    render(<AnalyticsSummaryPanel summary={a} />)
    expect(screen.getByTestId('analytics-summary')).toBeTruthy()
  })

  it('AnalyticsTabBar marks active tab', () => {
    const tabs = [
      { key: 'kpis' as const, label: 'KPIs', description: 'k', badge: 8 },
      { key: 'channels' as const, label: 'Channels', description: 'c', badge: 7 },
    ]
    render(<AnalyticsTabBar active="channels" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-channels').getAttribute('data-active')).toBe('true')
  })

  it('AnalyticsPage renders and switches tabs', () => {
    useAnalyticsStore.getState().hydrate(analyticsSampleSeed)
    render(<AnalyticsPage />)
    expect(screen.getByTestId('analytics-page')).toBeTruthy()
    expect(screen.getByTestId('analytics-kpi-grid')).toBeTruthy()
    act(() => { useAnalyticsStore.getState().setActiveTab('channels') })
    expect(screen.getByTestId('analytics-channel-table')).toBeTruthy()
    act(() => { useAnalyticsStore.getState().setActiveTab('funnels') })
    expect(screen.getByTestId('analytics-funnel-panel')).toBeTruthy()
  })

  it('AnalyticsPage search filter narrows KPIs', () => {
    useAnalyticsStore.getState().hydrate(analyticsSampleSeed)
    render(<AnalyticsPage />)
    act(() => { useAnalyticsStore.getState().setSearchTerm('revenue') })
    const cards = screen.getAllByTestId('analytics-kpi-card')
    expect(cards.length).toBeGreaterThan(0)
    cards.forEach((c) => expect(c.getAttribute('data-metric')).toBe('revenue'))
  })

  it('AnalyticsPage period filter narrows time series', () => {
    useAnalyticsStore.getState().hydrate(analyticsSampleSeed)
    render(<AnalyticsPage />)
    act(() => { useAnalyticsStore.getState().setActiveTab('timeseries'); useAnalyticsStore.getState().setPeriodFilter('day') })
    const rows = screen.getAllByTestId('analytics-timeseries-row')
    expect(rows.length).toBeGreaterThan(0)
  })
})

describe('useAnalyticsStore', () => {
  beforeEach(() => { _resetForTests(); useAnalyticsStore.getState().reset() })
  afterEach(() => { useAnalyticsStore.getState().reset() })

  it('starts empty', () => {
    const s = useAnalyticsStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.kpis).toEqual([])
  })

  it('hydrate populates view', () => {
    useAnalyticsStore.getState().hydrate(analyticsSampleSeed)
    const s = useAnalyticsStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.kpis.length).toBe(8)
    expect(s.view.summary.totalRevenue).toBeGreaterThan(0)
  })

  it('tabs / search / period', () => {
    const fn = useAnalyticsStore.getState()
    fn.setActiveTab('channels')
    expect(useAnalyticsStore.getState().activeTab).toBe('channels')
    fn.setSearchTerm('q')
    expect(useAnalyticsStore.getState().searchTerm).toBe('q')
    fn.setPeriodFilter('day')
    expect(useAnalyticsStore.getState().periodFilter).toBe('day')
  })

  it('reset clears', () => {
    useAnalyticsStore.getState().hydrate(analyticsSampleSeed)
    useAnalyticsStore.getState().reset()
    const s = useAnalyticsStore.getState()
    expect(s.view.kpis).toEqual([])
    expect(s.activeTab).toBe('kpis')
    expect(s.searchTerm).toBe('')
  })
})
