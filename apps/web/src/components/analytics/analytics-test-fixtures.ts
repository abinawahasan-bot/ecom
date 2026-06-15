import type { AnalyticsChannelBreakdown, AnalyticsDeviceBreakdown, AnalyticsFunnelStep, AnalyticsKpiPoint, AnalyticsTimeseries } from '@/lib/analytics'

export function buildKpi(overrides: Partial<AnalyticsKpiPoint> = {}): AnalyticsKpiPoint {
  return {
    id: 'kpi_test_1', metric: 'revenue', period: 'month',
    value: 120000, previousValue: 100000, change: 0.2, changeLabel: '+20.0%',
    tone: 'success', recordedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildTimeseries(overrides: Partial<AnalyticsTimeseries> = {}): AnalyticsTimeseries {
  return { id: 'ts_test_1', metric: 'revenue', period: 'day', bucket: '2025-01-01', value: 100, recordedAt: '2025-01-01T00:00:00.000Z', ...overrides }
}

export function buildChannel(overrides: Partial<AnalyticsChannelBreakdown> = {}): AnalyticsChannelBreakdown {
  return { id: 'chn_test_1', channel: 'direct', sessions: 1000, orders: 50, revenue: 5000, conversionRate: 0.05, recordedAt: '2025-01-01T00:00:00.000Z', ...overrides }
}

export function buildDevice(overrides: Partial<AnalyticsDeviceBreakdown> = {}): AnalyticsDeviceBreakdown {
  return { id: 'dev_test_1', device: 'mobile', sessions: 1000, orders: 50, bounceRate: 0.35, recordedAt: '2025-01-01T00:00:00.000Z', ...overrides }
}

export function buildFunnelStep(overrides: Partial<AnalyticsFunnelStep> = {}): AnalyticsFunnelStep {
  return { id: 'fun_test_1', goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 10000, dropoff: 0, conversionRate: 1, recordedAt: '2025-01-01T00:00:00.000Z', ...overrides }
}

export function buildKpiSeed(): AnalyticsKpiPoint[] {
  return [
    buildKpi({ id: 'k1', metric: 'revenue', period: 'month', value: 1_280_000, previousValue: 1_120_000, change: 0.143, changeLabel: '+14.3%', tone: 'success' }),
    buildKpi({ id: 'k2', metric: 'orders', period: 'month', value: 8420, previousValue: 7880, change: 0.069, changeLabel: '+6.9%', tone: 'success' }),
    buildKpi({ id: 'k3', metric: 'sessions', period: 'month', value: 412_000, previousValue: 405_000, change: 0.017, changeLabel: '+1.7%', tone: 'info' }),
    buildKpi({ id: 'k4', metric: 'conversion_rate', period: 'month', value: 0.0204, previousValue: 0.0195, change: 0.046, changeLabel: '+4.6%', tone: 'success' }),
    buildKpi({ id: 'k5', metric: 'avg_order_value', period: 'month', value: 152, previousValue: 142, change: 0.07, changeLabel: '+7.0%', tone: 'success' }),
    buildKpi({ id: 'k6', metric: 'cart_abandonment', period: 'month', value: 0.62, previousValue: 0.66, change: -0.061, changeLabel: '-6.1%', tone: 'success' }),
    buildKpi({ id: 'k7', metric: 'returning_customer_rate', period: 'month', value: 0.42, previousValue: 0.4, change: 0.05, changeLabel: '+5.0%', tone: 'success' }),
    buildKpi({ id: 'k8', metric: 'add_to_cart_rate', period: 'month', value: 0.085, previousValue: 0.082, change: 0.037, changeLabel: '+3.7%', tone: 'success' }),
  ]
}

export function buildChannelSeed(): AnalyticsChannelBreakdown[] {
  return [
    buildChannel({ id: 'c1', channel: 'direct', sessions: 85_000, orders: 2_400, revenue: 360_000, conversionRate: 0.028 }),
    buildChannel({ id: 'c2', channel: 'organic', sessions: 145_000, orders: 3_100, revenue: 488_000, conversionRate: 0.021 }),
    buildChannel({ id: 'c3', channel: 'paid', sessions: 92_000, orders: 1_600, revenue: 245_000, conversionRate: 0.017 }),
    buildChannel({ id: 'c4', channel: 'email', sessions: 38_000, orders: 920, revenue: 142_000, conversionRate: 0.024 }),
    buildChannel({ id: 'c5', channel: 'social', sessions: 38_000, orders: 320, revenue: 38_000, conversionRate: 0.0084 }),
    buildChannel({ id: 'c6', channel: 'referral', sessions: 9_000, orders: 60, revenue: 5_000, conversionRate: 0.0067 }),
    buildChannel({ id: 'c7', channel: 'affiliate', sessions: 5_000, orders: 20, revenue: 2_000, conversionRate: 0.004 }),
  ]
}

export function buildDeviceSeed(): AnalyticsDeviceBreakdown[] {
  return [
    buildDevice({ id: 'd1', device: 'mobile', sessions: 245_000, orders: 5_120, bounceRate: 0.32 }),
    buildDevice({ id: 'd2', device: 'desktop', sessions: 142_000, orders: 2_980, bounceRate: 0.28 }),
    buildDevice({ id: 'd3', device: 'tablet', sessions: 25_000, orders: 320, bounceRate: 0.41 }),
  ]
}

export function buildFunnelSeed(): AnalyticsFunnelStep[] {
  return [
    buildFunnelStep({ id: 'f1', goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 412_000, dropoff: 0, conversionRate: 1 }),
    buildFunnelStep({ id: 'f2', goal: 'complete_order', stepNumber: 2, stepLabel: 'View product', visitors: 184_000, dropoff: 228_000, conversionRate: 0.447 }),
    buildFunnelStep({ id: 'f3', goal: 'complete_order', stepNumber: 3, stepLabel: 'Add to cart', visitors: 35_000, dropoff: 149_000, conversionRate: 0.190 }),
    buildFunnelStep({ id: 'f4', goal: 'complete_order', stepNumber: 4, stepLabel: 'Begin checkout', visitors: 22_000, dropoff: 13_000, conversionRate: 0.629 }),
    buildFunnelStep({ id: 'f5', goal: 'complete_order', stepNumber: 5, stepLabel: 'Complete order', visitors: 8_420, dropoff: 13_580, conversionRate: 0.383 }),
  ]
}

export function buildTimeseriesSeed(): AnalyticsTimeseries[] {
  const out: AnalyticsTimeseries[] = []
  for (let i = 0; i < 30; i += 1) {
    const day = (i + 1).toString().padStart(2, '0')
    out.push(buildTimeseries({ id: `tr${i}`, metric: 'revenue', period: 'day', bucket: `2025-01-${day}`, value: 35_000 + Math.floor(Math.sin(i) * 8_000) + i * 200 }))
    out.push(buildTimeseries({ id: `to${i}`, metric: 'orders', period: 'day', bucket: `2025-01-${day}`, value: 240 + Math.floor(Math.cos(i) * 50) }))
  }
  return out
}
