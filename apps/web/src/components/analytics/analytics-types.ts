import type { AnalyticsChannel, AnalyticsChannelBreakdown, AnalyticsDevice, AnalyticsDeviceBreakdown, AnalyticsFunnelStep, AnalyticsGoal, AnalyticsKpiPoint, AnalyticsMetric, AnalyticsPeriod, AnalyticsStore, AnalyticsTimeseries } from '@/lib/analytics'
import {
  formatCurrency,
  formatDate,
  formatDelta,
  formatMetric,
  formatNumber,
  formatPercent,
} from '@/lib/analytics'

export type { AnalyticsChannel, AnalyticsDevice, AnalyticsGoal, AnalyticsKpiPoint, AnalyticsMetric, AnalyticsPeriod, AnalyticsTimeseries, AnalyticsStore, AnalyticsChannelBreakdown, AnalyticsDeviceBreakdown, AnalyticsFunnelStep }

export interface AnalyticsKpiView extends AnalyticsKpiPoint {
  metricLabel: string
  periodLabel: string
  formattedValue: string
  formattedPrevious: string
  direction: 'up' | 'down' | 'flat'
  currency: boolean
}

export function toKpiView(k: AnalyticsKpiPoint, currency: boolean = false): AnalyticsKpiView {
  return {
    ...k,
    metricLabel: formatMetric(k.metric),
    periodLabel: k.period.charAt(0).toUpperCase() + k.period.slice(1),
    formattedValue: currency ? formatCurrency(k.value) : formatNumber(k.value),
    formattedPrevious: currency ? formatCurrency(k.previousValue) : formatNumber(k.previousValue),
    direction: k.change > 0 ? 'up' : k.change < 0 ? 'down' : 'flat',
    currency,
  }
}

export interface AnalyticsChannelView extends AnalyticsChannelBreakdown {
  channelLabel: string
  formattedRevenue: string
  formattedSessions: string
  conversionRateLabel: string
  shareOfRevenue: number
  shareLabel: string
}

export function toChannelView(c: AnalyticsChannelBreakdown, totalRevenue: number): AnalyticsChannelView {
  const share = totalRevenue > 0 ? c.revenue / totalRevenue : 0
  return {
    ...c,
    channelLabel: c.channel.charAt(0).toUpperCase() + c.channel.slice(1),
    formattedRevenue: formatCurrency(c.revenue),
    formattedSessions: formatNumber(c.sessions),
    conversionRateLabel: formatPercent(c.conversionRate),
    shareOfRevenue: share,
    shareLabel: formatPercent(share),
  }
}

export interface AnalyticsDeviceView extends AnalyticsDeviceBreakdown {
  deviceLabel: string
  formattedSessions: string
  bounceRateLabel: string
}

export function toDeviceView(d: AnalyticsDeviceBreakdown): AnalyticsDeviceView {
  return { ...d, deviceLabel: d.device.charAt(0).toUpperCase() + d.device.slice(1), formattedSessions: formatNumber(d.sessions), bounceRateLabel: formatPercent(d.bounceRate) }
}

export interface AnalyticsFunnelStepView extends AnalyticsFunnelStep {
  goalLabel: string
  formattedVisitors: string
  conversionRateLabel: string
  dropoffLabel: string
}

export function toFunnelStepView(f: AnalyticsFunnelStep): AnalyticsFunnelStepView {
  return { ...f, goalLabel: f.goal.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()), formattedVisitors: formatNumber(f.visitors), conversionRateLabel: formatPercent(f.conversionRate), dropoffLabel: formatNumber(f.dropoff) }
}

export interface AnalyticsTimeseriesView extends AnalyticsTimeseries {
  metricLabel: string
  formattedValue: string
  periodLabel: string
  formattedDate: string
}

export function toTimeseriesView(t: AnalyticsTimeseries): AnalyticsTimeseriesView {
  return { ...t, metricLabel: formatMetric(t.metric), formattedValue: formatNumber(t.value), periodLabel: t.period.charAt(0).toUpperCase() + t.period.slice(1), formattedDate: formatDate(t.recordedAt) }
}

export interface AnalyticsSummary {
  totalKpis: number
  totalChannels: number
  totalDevices: number
  totalFunnelSteps: number
  totalRevenue: number
  totalOrders: number
  totalSessions: number
  avgOrderValue: number
  overallConversionRate: number
  topChannel: AnalyticsChannel | null
  formattedRevenue: string
  formattedOrders: string
  formattedSessions: string
  formattedAov: string
  conversionRateLabel: string
  summary: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
}

export function buildAnalyticsSummary(stats: { totalKpis: number; totalChannels: number; totalDevices: number; totalFunnelSteps: number; totalRevenue: number; totalOrders: number; totalSessions: number; avgOrderValue: number; overallConversionRate: number; topChannel: AnalyticsChannel | null }): AnalyticsSummary {
  const tone: AnalyticsSummary['tone'] = stats.totalRevenue > 0 ? 'success' : stats.totalSessions > 0 ? 'info' : 'neutral'
  return {
    ...stats,
    formattedRevenue: formatCurrency(stats.totalRevenue),
    formattedOrders: formatNumber(stats.totalOrders),
    formattedSessions: formatNumber(stats.totalSessions),
    formattedAov: formatCurrency(stats.avgOrderValue),
    conversionRateLabel: formatPercent(stats.overallConversionRate),
    summary: `${formatCurrency(stats.totalRevenue)} revenue · ${formatNumber(stats.totalOrders)} orders · ${formatNumber(stats.totalSessions)} sessions · AOV ${formatCurrency(stats.avgOrderValue)} · CVR ${formatPercent(stats.overallConversionRate)}`,
    tone,
  }
}

export function buildDeltaLabel(change: number): string { return formatDelta(change) }
export { formatMetric, formatPercent, formatNumber, formatCurrency, formatDate, formatDelta }
