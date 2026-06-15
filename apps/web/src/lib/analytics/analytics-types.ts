export type AnalyticsMetric = 'revenue' | 'orders' | 'sessions' | 'conversion_rate' | 'avg_order_value' | 'cart_abandonment' | 'returning_customer_rate' | 'add_to_cart_rate'
export type AnalyticsPeriod = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'custom'
export type AnalyticsChannel = 'direct' | 'organic' | 'paid' | 'email' | 'social' | 'referral' | 'affiliate'
export type AnalyticsDevice = 'desktop' | 'mobile' | 'tablet'
export type AnalyticsGoal = 'view_product' | 'add_to_cart' | 'begin_checkout' | 'complete_order' | 'signup_newsletter' | 'create_account'

export interface AnalyticsKpiPoint {
  id: string
  metric: AnalyticsMetric
  period: AnalyticsPeriod
  value: number
  previousValue: number
  change: number
  changeLabel: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  recordedAt: string
}

export interface AnalyticsTimeseries {
  id: string
  metric: AnalyticsMetric
  period: AnalyticsPeriod
  bucket: string
  value: number
  recordedAt: string
}

export interface AnalyticsChannelBreakdown {
  id: string
  channel: AnalyticsChannel
  sessions: number
  orders: number
  revenue: number
  conversionRate: number
  recordedAt: string
}

export interface AnalyticsDeviceBreakdown {
  id: string
  device: AnalyticsDevice
  sessions: number
  orders: number
  bounceRate: number
  recordedAt: string
}

export interface AnalyticsFunnelStep {
  id: string
  goal: AnalyticsGoal
  stepNumber: number
  stepLabel: string
  visitors: number
  dropoff: number
  conversionRate: number
  recordedAt: string
}

export interface AnalyticsStore {
  kpis: Map<string, AnalyticsKpiPoint>
  timeseries: Map<string, AnalyticsTimeseries>
  channels: Map<string, AnalyticsChannelBreakdown>
  devices: Map<string, AnalyticsDeviceBreakdown>
  funnels: Map<string, AnalyticsFunnelStep>
  sequence: number
  auditLog: { id: string; type: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }[]
}
