export type ReportStatus = 'draft' | 'scheduled' | 'running' | 'completed' | 'failed' | 'archived'
export type ReportFrequency = 'once' | 'daily' | 'weekly' | 'monthly' | 'quarterly' | 'yearly'
export type ReportFormat = 'csv' | 'pdf' | 'xlsx' | 'json' | 'html'
export type ReportCategory = 'sales' | 'inventory' | 'customers' | 'marketing' | 'finance' | 'operations' | 'products' | 'cohorts' | 'custom'
export type ReportRunStatus = 'queued' | 'running' | 'succeeded' | 'failed' | 'cancelled'
export type ReportDeliveryChannel = 'email' | 'webhook' | 'sftp' | 'in_app' | 'slack' | 's3'
export type ReportGrouping = 'day' | 'week' | 'month' | 'quarter' | 'year' | 'none'
export type ReportMetric = 'revenue' | 'orders' | 'units' | 'customers' | 'aov' | 'refunds' | 'cogs' | 'profit' | 'margin' | 'visits' | 'conversion_rate' | 'cart_abandonment' | 'ltv' | 'repeat_rate'
export type ReportDimension = 'date' | 'product' | 'category' | 'customer' | 'channel' | 'warehouse' | 'country' | 'campaign' | 'staff' | 'sku' | 'payment_method'

export interface ReportFilter {
  field: string
  operator: 'eq' | 'neq' | 'gt' | 'gte' | 'lt' | 'lte' | 'in' | 'nin' | 'contains' | 'between'
  value: string | number | boolean | null | (string | number)[]
}

export interface ReportSchedule {
  frequency: ReportFrequency
  hourOfDay: number
  dayOfWeek?: number
  dayOfMonth?: number
  timezone: string
}

export interface ReportRecipient {
  id: string
  type: 'user' | 'role' | 'email'
  identifier: string
  channels: ReportDeliveryChannel[]
}

export interface ReportColumn {
  field: string
  label: string
  aggregation: 'sum' | 'avg' | 'count' | 'min' | 'max' | 'distinct' | 'none'
  format: 'number' | 'currency' | 'percent' | 'date' | 'string'
  visible: boolean
}

export interface ReportDefinition {
  id: string
  name: string
  description: string
  category: ReportCategory
  status: ReportStatus
  metrics: ReportMetric[]
  dimensions: ReportDimension[]
  grouping: ReportGrouping
  filters: ReportFilter[]
  columns: ReportColumn[]
  schedule: ReportSchedule | null
  recipients: ReportRecipient[]
  formats: ReportFormat[]
  createdBy: string
  isPublic: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface ReportRow {
  dimension: string
  values: Record<string, number | string | null>
  metrics: Record<string, number>
  date: string
}

export interface ReportRun {
  id: string
  reportId: string
  status: ReportRunStatus
  startedAt: string
  completedAt?: string
  durationMs: number
  rowCount: number
  bytes: number
  errorMessage?: string
  triggeredBy: 'manual' | 'schedule' | 'api' | 'webhook'
  format: ReportFormat
  outputUrl?: string
}

export interface ReportSnapshot {
  id: string
  reportId: string
  runId: string
  generatedAt: string
  periodStart: string
  periodEnd: string
  totalRows: number
  totalRevenue: number
  totalOrders: number
  totals: Record<string, number>
  rows: ReportRow[]
  metadata: { generatedBy: string; format: ReportFormat; fileSize: number }
}

export interface ReportStats {
  totalReports: number
  byStatus: Record<ReportStatus, number>
  byCategory: Record<ReportCategory, number>
  byFormat: Record<ReportFormat, number>
  totalRuns: number
  runsByStatus: Record<ReportRunStatus, number>
  scheduled: number
  recentRuns: number
  failedRuns: number
  averageRunMs: number
  totalBytesGenerated: number
}

export interface CreateReportDefinitionInput {
  name: string
  description: string
  category: ReportCategory
  metrics: ReportMetric[]
  dimensions: ReportDimension[]
  grouping: ReportGrouping
  filters: ReportFilter[]
  columns: ReportColumn[]
  schedule: ReportSchedule | null
  recipients: ReportRecipient[]
  formats: ReportFormat[]
  createdBy: string
  isPublic: boolean
  tags: string[]
}

export interface UpdateReportDefinitionInput {
  name?: string
  description?: string
  status?: ReportStatus
  metrics?: ReportMetric[]
  dimensions?: ReportDimension[]
  grouping?: ReportGrouping
  filters?: ReportFilter[]
  columns?: ReportColumn[]
  schedule?: ReportSchedule | null
  recipients?: ReportRecipient[]
  formats?: ReportFormat[]
  isPublic?: boolean
  tags?: string[]
}

export interface ReportStore {
  reports: Map<string, ReportDefinition>
  runs: Map<string, ReportRun>
  snapshots: Map<string, ReportSnapshot>
  reportSequence: number
  runSequence: number
  snapshotSequence: number
  events: ReportEvent[]
}

export interface ReportEvent {
  id: string
  type: string
  occurredAt: string
  data: Record<string, string | number | boolean | null>
}
