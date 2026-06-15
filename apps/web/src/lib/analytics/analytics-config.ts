import type { AnalyticsChannel, AnalyticsDevice, AnalyticsGoal, AnalyticsMetric, AnalyticsPeriod } from './analytics-types'

export const ANALYTICS_CONFIG = {
  metrics: ['revenue', 'orders', 'sessions', 'conversion_rate', 'avg_order_value', 'cart_abandonment', 'returning_customer_rate', 'add_to_cart_rate'] as AnalyticsMetric[],
  periods: ['day', 'week', 'month', 'quarter', 'year', 'custom'] as AnalyticsPeriod[],
  channels: ['direct', 'organic', 'paid', 'email', 'social', 'referral', 'affiliate'] as AnalyticsChannel[],
  devices: ['desktop', 'mobile', 'tablet'] as AnalyticsDevice[],
  goals: ['view_product', 'add_to_cart', 'begin_checkout', 'complete_order', 'signup_newsletter', 'create_account'] as AnalyticsGoal[],
  maxBucketLabelLength: 40,
  maxSequenceBuckets: 365,
  maxFunnelSteps: 12,
  maxChannelCount: 8,
  isValidMetric(m: string): m is AnalyticsMetric { return (ANALYTICS_CONFIG.metrics as string[]).includes(m) },
  isValidPeriod(p: string): p is AnalyticsPeriod { return (ANALYTICS_CONFIG.periods as string[]).includes(p) },
  isValidChannel(c: string): c is AnalyticsChannel { return (ANALYTICS_CONFIG.channels as string[]).includes(c) },
  isValidDevice(d: string): d is AnalyticsDevice { return (ANALYTICS_CONFIG.devices as string[]).includes(d) },
  isValidGoal(g: string): g is AnalyticsGoal { return (ANALYTICS_CONFIG.goals as string[]).includes(g) },
}
