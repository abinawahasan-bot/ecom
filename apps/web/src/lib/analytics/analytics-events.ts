export const ANALYTICS_EVENT_TYPES = {
  KPI_RECORDED: 'analytics.kpi_recorded',
  TIMESERIES_RECORDED: 'analytics.timeseries_recorded',
  CHANNEL_RECORDED: 'analytics.channel_recorded',
  DEVICE_RECORDED: 'analytics.device_recorded',
  FUNNEL_RECORDED: 'analytics.funnel_recorded',
  KPI_DELETED: 'analytics.kpi_deleted',
  CHANNEL_DELETED: 'analytics.channel_deleted',
  DEVICE_DELETED: 'analytics.device_deleted',
  FUNNEL_DELETED: 'analytics.funnel_deleted',
  EXPORT_RUN: 'analytics.export_run',
} as const
export type AnalyticsEventType = (typeof ANALYTICS_EVENT_TYPES)[keyof typeof ANALYTICS_EVENT_TYPES]
