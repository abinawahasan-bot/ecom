import { describe, expect, it } from 'vitest'
import {
  deleteChannel,
  deleteDevice,
  deleteFunnel,
  deleteKpi,
  getAnalyticsStats,
  recordChannelBreakdown,
  recordDeviceBreakdown,
  recordFunnelStep,
  recordKpi,
  recordTimeseriesPoint,
} from './analytics-service'
import { createAnalyticsStore } from './analytics-store'

describe('analytics-service: KPIs', () => {
  it('recordKpi validates and computes change', () => {
    const s = createAnalyticsStore()
    const k = recordKpi(s, { metric: 'revenue', period: 'month', value: 120, previousValue: 100 })
    expect(k.change).toBeCloseTo(0.2)
    expect(k.tone).toBe('success')
    expect(k.changeLabel).toBe('+20.0%')
  })
  it('recordKpi rejects invalid', () => {
    const s = createAnalyticsStore()
    expect(() => recordKpi(s, { metric: 'xx' as 'revenue', period: 'month', value: 1 })).toThrow(/metric/i)
    expect(() => recordKpi(s, { metric: 'revenue', period: 'xx' as 'month', value: 1 })).toThrow(/period/i)
    expect(() => recordKpi(s, { metric: 'revenue', period: 'month', value: -1 })).toThrow(/non-negative/i)
    expect(() => recordKpi(s, { metric: 'revenue', period: 'month', value: 1, previousValue: -1 })).toThrow(/previous/i)
  })
  it('recordKpi when previous is 0 and value > 0', () => {
    const s = createAnalyticsStore()
    const k = recordKpi(s, { metric: 'revenue', period: 'month', value: 100, previousValue: 0 })
    expect(k.change).toBe(1)
  })
  it('recordKpi when both are 0 is neutral', () => {
    const s = createAnalyticsStore()
    const k = recordKpi(s, { metric: 'revenue', period: 'month', value: 0, previousValue: 0 })
    expect(k.tone).toBe('neutral')
  })
  it('deleteKpi 404', () => {
    const s = createAnalyticsStore()
    expect(() => deleteKpi(s, 'nope')).toThrow(/not found/i)
    const k = recordKpi(s, { metric: 'revenue', period: 'month', value: 100 })
    deleteKpi(s, k.id)
  })
})

describe('analytics-service: timeseries', () => {
  it('recordTimeseriesPoint validates and appends', () => {
    const s = createAnalyticsStore()
    recordTimeseriesPoint(s, { metric: 'revenue', period: 'day', bucket: '2025-01-01', value: 100 })
    recordTimeseriesPoint(s, { metric: 'revenue', period: 'day', bucket: '2025-01-02', value: 200 })
    expect(s.timeseries.size).toBe(2)
  })
  it('recordTimeseriesPoint rejects invalid', () => {
    const s = createAnalyticsStore()
    expect(() => recordTimeseriesPoint(s, { metric: 'xx' as 'revenue', period: 'day', bucket: 'b', value: 1 })).toThrow(/metric/i)
    expect(() => recordTimeseriesPoint(s, { metric: 'revenue', period: 'day', bucket: '', value: 1 })).toThrow(/bucket/i)
    expect(() => recordTimeseriesPoint(s, { metric: 'revenue', period: 'day', bucket: 'x'.repeat(100), value: 1 })).toThrow(/long/i)
    expect(() => recordTimeseriesPoint(s, { metric: 'revenue', period: 'day', bucket: 'b', value: -1 })).toThrow(/non-negative/i)
  })
  it('recordTimeseriesPoint caps at maxSequenceBuckets', () => {
    const s = createAnalyticsStore()
    for (let i = 0; i < 365; i += 1) recordTimeseriesPoint(s, { metric: 'orders', period: 'day', bucket: `b${i}`, value: 1 })
    expect(() => recordTimeseriesPoint(s, { metric: 'orders', period: 'day', bucket: 'over', value: 1 })).toThrow(/too many/i)
  })
})

describe('analytics-service: channels / devices / funnels', () => {
  it('recordChannelBreakdown computes conversion', () => {
    const s = createAnalyticsStore()
    const c = recordChannelBreakdown(s, { channel: 'direct', sessions: 100, orders: 5, revenue: 500 })
    expect(c.conversionRate).toBe(0.05)
  })
  it('recordChannelBreakdown validates', () => {
    const s = createAnalyticsStore()
    expect(() => recordChannelBreakdown(s, { channel: 'xx' as 'direct', sessions: 0, orders: 0, revenue: 0 })).toThrow(/channel/i)
    expect(() => recordChannelBreakdown(s, { channel: 'direct', sessions: -1, orders: 0, revenue: 0 })).toThrow(/sessions/i)
    expect(() => recordChannelBreakdown(s, { channel: 'direct', sessions: 0, orders: -1, revenue: 0 })).toThrow(/orders/i)
    expect(() => recordChannelBreakdown(s, { channel: 'direct', sessions: 0, orders: 0, revenue: -1 })).toThrow(/revenue/i)
  })
  it('recordDeviceBreakdown validates', () => {
    const s = createAnalyticsStore()
    const d = recordDeviceBreakdown(s, { device: 'mobile', sessions: 100, orders: 5, bounceRate: 0.3 })
    expect(d.bounceRate).toBe(0.3)
    expect(() => recordDeviceBreakdown(s, { device: 'xx' as 'mobile', sessions: 0, orders: 0, bounceRate: 0 })).toThrow(/device/i)
    expect(() => recordDeviceBreakdown(s, { device: 'mobile', sessions: -1, orders: 0, bounceRate: 0 })).toThrow(/sessions/i)
    expect(() => recordDeviceBreakdown(s, { device: 'mobile', sessions: 0, orders: -1, bounceRate: 0 })).toThrow(/orders/i)
    expect(() => recordDeviceBreakdown(s, { device: 'mobile', sessions: 0, orders: 0, bounceRate: -1 })).toThrow(/bounce/i)
    expect(() => recordDeviceBreakdown(s, { device: 'mobile', sessions: 0, orders: 0, bounceRate: 2 })).toThrow(/bounce/i)
  })
  it('recordFunnelStep validates and computes dropoff/conversion', () => {
    const s = createAnalyticsStore()
    recordFunnelStep(s, { goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 1000 })
    const s2 = recordFunnelStep(s, { goal: 'complete_order', stepNumber: 2, stepLabel: 'Add to cart', visitors: 500 })
    expect(s2.dropoff).toBe(500)
    expect(s2.conversionRate).toBe(0.5)
  })
  it('recordFunnelStep validates', () => {
    const s = createAnalyticsStore()
    expect(() => recordFunnelStep(s, { goal: 'xx' as 'complete_order', stepNumber: 1, stepLabel: 'a', visitors: 1 })).toThrow(/goal/i)
    expect(() => recordFunnelStep(s, { goal: 'complete_order', stepNumber: 0, stepLabel: 'a', visitors: 1 })).toThrow(/>= 1/i)
    expect(() => recordFunnelStep(s, { goal: 'complete_order', stepNumber: 13, stepLabel: 'a', visitors: 1 })).toThrow(/<=/i)
    expect(() => recordFunnelStep(s, { goal: 'complete_order', stepNumber: 1, stepLabel: '', visitors: 1 })).toThrow(/label/i)
    expect(() => recordFunnelStep(s, { goal: 'complete_order', stepNumber: 1, stepLabel: 'a', visitors: -1 })).toThrow(/visitors/i)
  })
  it('deleteChannel / Device / Funnel 404', () => {
    const s = createAnalyticsStore()
    expect(() => deleteChannel(s, 'x')).toThrow(/not found/i)
    expect(() => deleteDevice(s, 'x')).toThrow(/not found/i)
    expect(() => deleteFunnel(s, 'x')).toThrow(/not found/i)
  })
})

describe('analytics-service: stats', () => {
  it('getAnalyticsStats aggregates', () => {
    const s = createAnalyticsStore()
    recordKpi(s, { metric: 'revenue', period: 'month', value: 1000 })
    recordChannelBreakdown(s, { channel: 'direct', sessions: 100, orders: 5, revenue: 500 })
    recordChannelBreakdown(s, { channel: 'organic', sessions: 200, orders: 10, revenue: 1500 })
    recordDeviceBreakdown(s, { device: 'mobile', sessions: 300, orders: 15, bounceRate: 0.3 })
    recordFunnelStep(s, { goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 1000 })
    const stats = getAnalyticsStats(s)
    expect(stats.totalKpis).toBe(1)
    expect(stats.totalRevenue).toBe(2000)
    expect(stats.totalOrders).toBe(15)
    expect(stats.totalSessions).toBe(300)
    expect(stats.avgOrderValue).toBeCloseTo(2000 / 15)
    expect(stats.topChannel).toBe('organic')
  })
})
