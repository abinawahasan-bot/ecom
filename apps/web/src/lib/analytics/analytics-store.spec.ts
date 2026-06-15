import { describe, expect, it } from 'vitest'
import { appendAudit, createAnalyticsStore, getChannelById, getDeviceById, getFunnelById, getKpiById, getTimeseriesById, listChannels, listDevices, listFunnels, listKpis, listTimeseries, listTimeseriesByMetric, nextSequence } from './analytics-store'

describe('analytics-store', () => {
  it('createAnalyticsStore empty', () => {
    const s = createAnalyticsStore()
    expect(s.kpis.size).toBe(0)
    expect(s.timeseries.size).toBe(0)
    expect(s.sequence).toBe(0)
    expect(s.auditLog).toEqual([])
  })
  it('nextSequence increments', () => {
    const s = createAnalyticsStore()
    expect(nextSequence(s)).toBe(1)
    expect(nextSequence(s)).toBe(2)
  })
  it('get/list kpis', () => {
    const s = createAnalyticsStore()
    s.kpis.set('k1', { id: 'k1', metric: 'revenue', period: 'month', value: 100, previousValue: 80, change: 0.25, changeLabel: '+25%', tone: 'success', recordedAt: '2025-01-01T00:00:00.000Z' })
    expect(getKpiById(s, 'k1')?.value).toBe(100)
    expect(listKpis(s).length).toBe(1)
  })
  it('listTimeseriesByMetric filters and sorts', () => {
    const s = createAnalyticsStore()
    s.timeseries.set('t1', { id: 't1', metric: 'revenue', period: 'day', bucket: '2025-01-01', value: 100, recordedAt: '2025-01-01T00:00:00.000Z' })
    s.timeseries.set('t2', { id: 't2', metric: 'orders', period: 'day', bucket: '2025-01-01', value: 10, recordedAt: '2025-01-01T00:00:00.000Z' })
    s.timeseries.set('t3', { id: 't3', metric: 'revenue', period: 'day', bucket: '2025-01-02', value: 200, recordedAt: '2025-01-02T00:00:00.000Z' })
    expect(getTimeseriesById(s, 't1')?.metric).toBe('revenue')
    expect(listTimeseries(s).length).toBe(3)
    expect(listTimeseriesByMetric(s, 'revenue').map((t) => t.id)).toEqual(['t1', 't3'])
  })
  it('listChannels / Devices / Funnels', () => {
    const s = createAnalyticsStore()
    s.channels.set('c1', { id: 'c1', channel: 'direct', sessions: 100, orders: 10, revenue: 1000, conversionRate: 0.1, recordedAt: '2025-01-01T00:00:00.000Z' })
    s.devices.set('d1', { id: 'd1', device: 'mobile', sessions: 100, orders: 10, bounceRate: 0.3, recordedAt: '2025-01-01T00:00:00.000Z' })
    s.funnels.set('f1', { id: 'f1', goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 1000, dropoff: 0, conversionRate: 1, recordedAt: '2025-01-01T00:00:00.000Z' })
    expect(getChannelById(s, 'c1')?.channel).toBe('direct')
    expect(getDeviceById(s, 'd1')?.device).toBe('mobile')
    expect(getFunnelById(s, 'f1')?.stepNumber).toBe(1)
    expect(listChannels(s).length).toBe(1)
    expect(listDevices(s).length).toBe(1)
    expect(listFunnels(s).length).toBe(1)
  })
  it('appendAudit', () => {
    const s = createAnalyticsStore()
    appendAudit(s, 'x', { y: 1 })
    expect(s.auditLog.length).toBe(1)
  })
})
