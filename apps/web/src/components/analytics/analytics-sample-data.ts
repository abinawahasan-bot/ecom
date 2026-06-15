import { buildChannelSeed, buildDeviceSeed, buildFunnelSeed, buildKpiSeed, buildTimeseriesSeed } from './analytics-test-fixtures'
import type { AnalyticsChannelBreakdown, AnalyticsDeviceBreakdown, AnalyticsFunnelStep, AnalyticsKpiPoint, AnalyticsTimeseries } from '@/lib/analytics'

export interface AnalyticsSeed {
  kpis: AnalyticsKpiPoint[]
  timeseries: AnalyticsTimeseries[]
  channels: AnalyticsChannelBreakdown[]
  devices: AnalyticsDeviceBreakdown[]
  funnels: AnalyticsFunnelStep[]
}

export function buildAnalyticsSeed(): AnalyticsSeed {
  return { kpis: buildKpiSeed(), timeseries: buildTimeseriesSeed(), channels: buildChannelSeed(), devices: buildDeviceSeed(), funnels: buildFunnelSeed() }
}

export const analyticsSampleSeed: AnalyticsSeed = buildAnalyticsSeed()
