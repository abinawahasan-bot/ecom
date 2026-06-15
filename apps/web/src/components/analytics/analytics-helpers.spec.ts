import { describe, expect, it } from 'vitest'
import { buildAnalyticsSummary, toChannelView, toDeviceView, toFunnelStepView, toKpiView, toTimeseriesView } from './analytics-types'
import { buildChannel, buildDevice, buildFunnelStep, buildKpi, buildKpiSeed, buildTimeseries } from './analytics-test-fixtures'

describe('analytics-types and helpers', () => {
  it('toKpiView maps labels and formats value', () => {
    const k = buildKpi({ metric: 'revenue', value: 1000, previousValue: 800 })
    const v = toKpiView(k, true)
    expect(v.metricLabel).toBe('Revenue')
    expect(v.periodLabel).toBe('Month')
    expect(v.formattedValue).toBe('$1,000')
    expect(v.direction).toBe('up')
    expect(v.currency).toBe(true)
  })

  it('toKpiView non-currency', () => {
    const v = toKpiView(buildKpi({ metric: 'orders', value: 100, previousValue: 100, change: 0, changeLabel: '0%', tone: 'neutral' }), false)
    expect(v.formattedValue).toBe('100')
    expect(v.direction).toBe('flat')
  })

  it('toChannelView computes share', () => {
    const v = toChannelView(buildChannel({ revenue: 200 }), 1000)
    expect(v.shareOfRevenue).toBe(0.2)
    expect(v.shareLabel).toBe('20%')
    expect(v.channelLabel).toBe('Direct')
  })

  it('toChannelView share is 0 when totalRevenue is 0', () => {
    const v = toChannelView(buildChannel({ revenue: 0 }), 0)
    expect(v.shareOfRevenue).toBe(0)
  })

  it('toDeviceView formats bounce rate', () => {
    const v = toDeviceView(buildDevice({ bounceRate: 0.3 }))
    expect(v.bounceRateLabel).toBe('30%')
    expect(v.deviceLabel).toBe('Mobile')
  })

  it('toFunnelStepView formats step', () => {
    const v = toFunnelStepView(buildFunnelStep({ visitors: 1000, dropoff: 200, conversionRate: 0.8 }))
    expect(v.formattedVisitors).toBe('1,000')
    expect(v.dropoffLabel).toBe('200')
    expect(v.conversionRateLabel).toBe('80%')
  })

  it('toTimeseriesView formats value', () => {
    const v = toTimeseriesView(buildTimeseries({ value: 1500 }))
    expect(v.metricLabel).toBe('Revenue')
    expect(v.formattedValue).toBe('1,500')
    expect(v.periodLabel).toBe('Day')
  })

  it('buildAnalyticsSummary', () => {
    const a = buildAnalyticsSummary({ totalKpis: 1, totalChannels: 1, totalDevices: 1, totalFunnelSteps: 1, totalRevenue: 1000, totalOrders: 10, totalSessions: 100, avgOrderValue: 100, overallConversionRate: 0.1, topChannel: 'direct' })
    expect(a.tone).toBe('success')
    expect(a.summary).toContain('$1,000')
    expect(a.formattedAov).toBe('$100')
  })

  it('buildAnalyticsSummary quiet state', () => {
    const a = buildAnalyticsSummary({ totalKpis: 0, totalChannels: 0, totalDevices: 0, totalFunnelSteps: 0, totalRevenue: 0, totalOrders: 0, totalSessions: 0, avgOrderValue: 0, overallConversionRate: 0, topChannel: null })
    expect(a.tone).toBe('neutral')
  })

  it('buildKpiSeed has 8 KPIs', () => {
    expect(buildKpiSeed().length).toBe(8)
  })
})
