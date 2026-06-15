import { ANALYTICS_CONFIG } from './analytics-config'
import { NotFoundError, ValidationError } from './analytics-errors'
import { changeTone, formatDelta, isValidChannel, isValidDevice, isValidGoal, isValidMetric, isValidPeriod, nowIso } from './analytics-helpers'
import { appendAudit, getChannelById, getDeviceById, getFunnelById, getKpiById, listChannels, listDevices, listFunnels, listKpis, listTimeseriesByMetric } from './analytics-store'
import type { AnalyticsChannel, AnalyticsChannelBreakdown, AnalyticsDevice, AnalyticsDeviceBreakdown, AnalyticsFunnelStep, AnalyticsGoal, AnalyticsKpiPoint, AnalyticsMetric, AnalyticsPeriod, AnalyticsStore, AnalyticsTimeseries } from './analytics-types'

export function recordKpi(store: AnalyticsStore, input: { metric: AnalyticsMetric; period: AnalyticsPeriod; value: number; previousValue?: number; recordedAt?: string }): AnalyticsKpiPoint {
  if (!isValidMetric(input.metric)) throw new ValidationError('Invalid metric', 'metric')
  if (!isValidPeriod(input.period)) throw new ValidationError('Invalid period', 'period')
  if (input.value < 0) throw new ValidationError('Value must be non-negative', 'value')
  if (input.previousValue !== undefined && input.previousValue < 0) throw new ValidationError('Previous value must be non-negative', 'previousValue')
  const previous = input.previousValue ?? 0
  const change = previous === 0 ? (input.value > 0 ? 1 : 0) : (input.value - previous) / previous
  const k: AnalyticsKpiPoint = {
    id: `kpi_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    metric: input.metric, period: input.period,
    value: input.value, previousValue: previous, change, changeLabel: formatDelta(change),
    tone: changeTone(change),
    recordedAt: input.recordedAt ?? nowIso(),
  }
  store.kpis.set(k.id, k)
  appendAudit(store, 'analytics.kpi_recorded', { id: k.id, metric: k.metric, value: k.value })
  return k
}

export function recordTimeseriesPoint(store: AnalyticsStore, input: { metric: AnalyticsMetric; period: AnalyticsPeriod; bucket: string; value: number; recordedAt?: string }): AnalyticsTimeseries {
  if (!isValidMetric(input.metric)) throw new ValidationError('Invalid metric', 'metric')
  if (!isValidPeriod(input.period)) throw new ValidationError('Invalid period', 'period')
  if (!input.bucket) throw new ValidationError('Bucket required', 'bucket')
  if (input.bucket.length > ANALYTICS_CONFIG.maxBucketLabelLength) throw new ValidationError('Bucket label too long', 'bucket')
  if (input.value < 0) throw new ValidationError('Value must be non-negative', 'value')
  const existing = listTimeseriesByMetric(store, input.metric)
  if (existing.length >= ANALYTICS_CONFIG.maxSequenceBuckets) throw new ValidationError('Too many buckets for metric', 'metric')
  const t: AnalyticsTimeseries = { id: `ts_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, metric: input.metric, period: input.period, bucket: input.bucket, value: input.value, recordedAt: input.recordedAt ?? nowIso() }
  store.timeseries.set(t.id, t)
  appendAudit(store, 'analytics.timeseries_recorded', { id: t.id, metric: t.metric, bucket: t.bucket })
  return t
}

export function recordChannelBreakdown(store: AnalyticsStore, input: { channel: AnalyticsChannel; sessions: number; orders: number; revenue: number }): AnalyticsChannelBreakdown {
  if (!isValidChannel(input.channel)) throw new ValidationError('Invalid channel', 'channel')
  if (input.sessions < 0) throw new ValidationError('Sessions must be non-negative', 'sessions')
  if (input.orders < 0) throw new ValidationError('Orders must be non-negative', 'orders')
  if (input.revenue < 0) throw new ValidationError('Revenue must be non-negative', 'revenue')
  const c: AnalyticsChannelBreakdown = {
    id: `chn_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    channel: input.channel,
    sessions: input.sessions, orders: input.orders, revenue: input.revenue,
    conversionRate: input.sessions > 0 ? input.orders / input.sessions : 0,
    recordedAt: nowIso(),
  }
  store.channels.set(c.id, c)
  appendAudit(store, 'analytics.channel_recorded', { id: c.id, channel: c.channel })
  return c
}

export function recordDeviceBreakdown(store: AnalyticsStore, input: { device: AnalyticsDevice; sessions: number; orders: number; bounceRate: number }): AnalyticsDeviceBreakdown {
  if (!isValidDevice(input.device)) throw new ValidationError('Invalid device', 'device')
  if (input.sessions < 0) throw new ValidationError('Sessions must be non-negative', 'sessions')
  if (input.orders < 0) throw new ValidationError('Orders must be non-negative', 'orders')
  if (input.bounceRate < 0 || input.bounceRate > 1) throw new ValidationError('Bounce rate must be 0..1', 'bounceRate')
  const d: AnalyticsDeviceBreakdown = { id: `dev_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, device: input.device, sessions: input.sessions, orders: input.orders, bounceRate: input.bounceRate, recordedAt: nowIso() }
  store.devices.set(d.id, d)
  appendAudit(store, 'analytics.device_recorded', { id: d.id, device: d.device })
  return d
}

export function recordFunnelStep(store: AnalyticsStore, input: { goal: AnalyticsGoal; stepNumber: number; stepLabel: string; visitors: number }): AnalyticsFunnelStep {
  if (!isValidGoal(input.goal)) throw new ValidationError('Invalid goal', 'goal')
  if (input.stepNumber < 1) throw new ValidationError('Step number must be >= 1', 'stepNumber')
  if (input.stepNumber > ANALYTICS_CONFIG.maxFunnelSteps) throw new ValidationError(`Step number must be <= ${ANALYTICS_CONFIG.maxFunnelSteps}`, 'stepNumber')
  if (!input.stepLabel) throw new ValidationError('Step label required', 'stepLabel')
  if (input.visitors < 0) throw new ValidationError('Visitors must be non-negative', 'visitors')
  const previous = listFunnels(store).find((s) => s.goal === input.goal && s.stepNumber === input.stepNumber - 1)
  const dropoff = previous ? Math.max(0, previous.visitors - input.visitors) : 0
  const conversionRate = previous ? (input.visitors / Math.max(1, previous.visitors)) : 1
  const f: AnalyticsFunnelStep = { id: `fun_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, goal: input.goal, stepNumber: input.stepNumber, stepLabel: input.stepLabel, visitors: input.visitors, dropoff, conversionRate, recordedAt: nowIso() }
  store.funnels.set(f.id, f)
  appendAudit(store, 'analytics.funnel_recorded', { id: f.id, goal: f.goal, step: f.stepNumber })
  return f
}

export function deleteKpi(store: AnalyticsStore, id: string): void {
  if (!getKpiById(store, id)) throw new NotFoundError('KPI', id)
  store.kpis.delete(id)
}

export function deleteChannel(store: AnalyticsStore, id: string): void {
  if (!getChannelById(store, id)) throw new NotFoundError('Channel', id)
  store.channels.delete(id)
}

export function deleteDevice(store: AnalyticsStore, id: string): void {
  if (!getDeviceById(store, id)) throw new NotFoundError('Device', id)
  store.devices.delete(id)
}

export function deleteFunnel(store: AnalyticsStore, id: string): void {
  if (!getFunnelById(store, id)) throw new NotFoundError('Funnel', id)
  store.funnels.delete(id)
}

export function getAnalyticsStats(store: AnalyticsStore) {
  const kpis = listKpis(store)
  const channels = listChannels(store)
  const devices = listDevices(store)
  const funnels = listFunnels(store)
  const totalRevenue = channels.reduce((s, c) => s + c.revenue, 0)
  const totalOrders = channels.reduce((s, c) => s + c.orders, 0)
  const totalSessions = channels.reduce((s, c) => s + c.sessions, 0)
  return {
    totalKpis: kpis.length,
    totalChannels: channels.length,
    totalDevices: devices.length,
    totalFunnelSteps: funnels.length,
    totalRevenue,
    totalOrders,
    totalSessions,
    avgOrderValue: totalOrders > 0 ? totalRevenue / totalOrders : 0,
    overallConversionRate: totalSessions > 0 ? totalOrders / totalSessions : 0,
    topChannel: channels[0]?.channel ?? null,
  }
}

export { listKpis, listTimeseries, listTimeseriesByMetric, listChannels, listDevices, listFunnels, getKpiById, getChannelById, getDeviceById, getFunnelById, nextSequence } from './analytics-store'
