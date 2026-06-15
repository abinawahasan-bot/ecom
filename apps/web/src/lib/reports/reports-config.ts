import type { ReportCategory, ReportFormat, ReportRunStatus, ReportStatus } from './reports-types'

export const REPORTS_CONFIG = {
  statuses: ['draft', 'scheduled', 'running', 'completed', 'failed', 'archived'] as ReportStatus[],
  frequencies: ['once', 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'],
  formats: ['csv', 'pdf', 'xlsx', 'json', 'html'] as ReportFormat[],
  categories: ['sales', 'inventory', 'customers', 'marketing', 'finance', 'operations', 'products', 'cohorts', 'custom'] as ReportCategory[],
  runStatuses: ['queued', 'running', 'succeeded', 'failed', 'cancelled'] as ReportRunStatus[],
  metrics: ['revenue', 'orders', 'units', 'customers', 'aov', 'refunds', 'cogs', 'profit', 'margin', 'visits', 'conversion_rate', 'cart_abandonment', 'ltv', 'repeat_rate'],
  dimensions: ['date', 'product', 'category', 'customer', 'channel', 'warehouse', 'country', 'campaign', 'staff', 'sku', 'payment_method'],
  groupings: ['day', 'week', 'month', 'quarter', 'year', 'none'],
  maxNameLength: 200,
  maxDescriptionLength: 2000,
  maxTagsPerReport: 20,
  maxRecipientsPerReport: 50,
  maxColumnsPerReport: 30,
  maxFiltersPerReport: 25,
  maxRowsPerRun: 100000,
  defaultCurrency: 'USD',
  retentionDays: 365,
  maxConcurrentRuns: 5,
}

export type ReportConfig = typeof REPORTS_CONFIG
