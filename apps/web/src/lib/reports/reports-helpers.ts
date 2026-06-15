import { REPORTS_CONFIG } from './reports-config'
import { ReportConflictError, ReportNotFoundError, ReportValidationError } from './reports-errors'
import type { ReportCategory, ReportDefinition, ReportFilter, ReportFormat, ReportFrequency, ReportMetric, ReportRun, ReportRunStatus, ReportSchedule, ReportStatus, ReportStore } from './reports-types'

let counter = 0
export function generateId(prefix: string): string { counter += 1; return `${prefix}_${Date.now().toString(36)}${counter.toString(36).padStart(2, '0')}` }

export function nowIso(): string { return new Date().toISOString() }

export function isValidStatus(s: string): s is ReportStatus { return (REPORTS_CONFIG.statuses as string[]).includes(s) }
export function isValidCategory(s: string): s is ReportCategory { return (REPORTS_CONFIG.categories as string[]).includes(s) }
export function isValidFormat(s: string): s is ReportFormat { return (REPORTS_CONFIG.formats as string[]).includes(s) }
export function isValidFrequency(s: string): s is ReportFrequency { return (REPORTS_CONFIG.frequencies as string[]).includes(s) }
export function isValidMetric(s: string): s is ReportMetric { return (REPORTS_CONFIG.metrics as string[]).includes(s) }

export function isValidFilter(f: ReportFilter): boolean {
  const ops = ['eq', 'neq', 'gt', 'gte', 'lt', 'lte', 'in', 'nin', 'contains', 'between']
  if (!ops.includes(f.operator)) return false
  if (!f.field || typeof f.field !== 'string') return false
  return true
}

export function isValidSchedule(s: ReportSchedule | null): boolean {
  if (s === null) return true
  if (!isValidFrequency(s.frequency)) return false
  if (s.hourOfDay < 0 || s.hourOfDay > 23) return false
  if (s.frequency === 'weekly' && (s.dayOfWeek === undefined || s.dayOfWeek < 0 || s.dayOfWeek > 6)) return false
  if ((s.frequency === 'monthly' || s.frequency === 'quarterly' || s.frequency === 'yearly') && (s.dayOfMonth === undefined || s.dayOfMonth < 1 || s.dayOfMonth > 31)) return false
  return true
}

export function isValidRunStatus(s: string): s is ReportRunStatus { return (REPORTS_CONFIG.runStatuses as string[]).includes(s) }

export function assertFound<T>(value: T | undefined, resource: string, id: string): T {
  if (value === undefined) throw new ReportNotFoundError(`${resource} '${id}'`)
  return value
}

export function assertUnique<T>(items: T[], predicate: (item: T) => boolean, message: string): void {
  for (const i of items) { if (predicate(i)) throw new ReportConflictError(message) }
}

export function validateReportDefinitionInput(input: { name: string; description: string; metrics: string[]; dimensions: string[]; columns: { field: string }[]; filters: ReportFilter[]; recipients: unknown[]; tags: string[]; formats: string[]; category: string }): void {
  if (!input.name || input.name.trim().length === 0) throw new ReportValidationError('Name is required', 'name')
  if (input.name.length > REPORTS_CONFIG.maxNameLength) throw new ReportValidationError('Name too long', 'name')
  if (input.description.length > REPORTS_CONFIG.maxDescriptionLength) throw new ReportValidationError('Description too long', 'description')
  if (!isValidCategory(input.category)) throw new ReportValidationError('Invalid category', 'category')
  if (input.metrics.length === 0) throw new ReportValidationError('At least one metric is required', 'metrics')
  if (input.metrics.length > 30) throw new ReportValidationError('Too many metrics', 'metrics')
  for (const m of input.metrics) { if (!isValidMetric(m)) throw new ReportValidationError(`Invalid metric: ${m}`, 'metrics') }
  if (input.dimensions.length === 0) throw new ReportValidationError('At least one dimension is required', 'dimensions')
  for (const d of input.dimensions) { if (!(REPORTS_CONFIG.dimensions as string[]).includes(d)) throw new ReportValidationError(`Invalid dimension: ${d}`, 'dimensions') }
  if (input.columns.length === 0) throw new ReportValidationError('At least one column is required', 'columns')
  if (input.columns.length > REPORTS_CONFIG.maxColumnsPerReport) throw new ReportValidationError('Too many columns', 'columns')
  for (const c of input.columns) { if (!c.field) throw new ReportValidationError('Column field is required', 'columns') }
  if (input.filters.length > REPORTS_CONFIG.maxFiltersPerReport) throw new ReportValidationError('Too many filters', 'filters')
  for (const f of input.filters) { if (!isValidFilter(f)) throw new ReportValidationError('Invalid filter', 'filters') }
  if (input.recipients.length > REPORTS_CONFIG.maxRecipientsPerReport) throw new ReportValidationError('Too many recipients', 'recipients')
  if (input.tags.length > REPORTS_CONFIG.maxTagsPerReport) throw new ReportValidationError('Too many tags', 'tags')
  for (const t of input.tags) { if (typeof t !== 'string' || t.length === 0) throw new ReportValidationError('Invalid tag', 'tags') }
  if (input.formats.length === 0) throw new ReportValidationError('At least one format is required', 'formats')
  for (const f of input.formats) { if (!isValidFormat(f)) throw new ReportValidationError(`Invalid format: ${f}`, 'formats') }
}

export function isReportStatusTransitionAllowed(from: ReportStatus, to: ReportStatus): boolean {
  const transitions: Record<ReportStatus, ReportStatus[]> = {
    draft: ['scheduled', 'running', 'archived'],
    scheduled: ['running', 'draft', 'archived'],
    running: ['completed', 'failed', 'archived'],
    completed: ['archived', 'running'],
    failed: ['draft', 'running', 'archived'],
    archived: ['draft'],
  }
  return transitions[from]?.includes(to) ?? false
}

export function isRunStatusTransitionAllowed(from: ReportRunStatus, to: ReportRunStatus): boolean {
  const transitions: Record<ReportRunStatus, ReportRunStatus[]> = {
    queued: ['running', 'cancelled'],
    running: ['succeeded', 'failed', 'cancelled'],
    succeeded: [],
    failed: ['running'],
    cancelled: ['running'],
  }
  return transitions[from]?.includes(to) ?? false
}

export function getReport(store: ReportStore, id: string): ReportDefinition | undefined { return store.reports.get(id) }
export function getRun(store: ReportStore, id: string): ReportRun | undefined { return store.runs.get(id) }
export function listAllReports(store: ReportStore): ReportDefinition[] { return Array.from(store.reports.values()) }
export function listAllRuns(store: ReportStore): ReportRun[] { return Array.from(store.runs.values()) }
export function listActiveReports(store: ReportStore): ReportDefinition[] { return listAllReports(store).filter((r) => r.status !== 'archived') }
export function listRunsForReport(store: ReportStore, reportId: string): ReportRun[] { return listAllRuns(store).filter((r) => r.reportId === reportId) }

export function appendEvent(store: ReportStore, type: string, data: Record<string, string | number | boolean | null>): void {
  store.events.push({ id: generateId('evt'), type, occurredAt: nowIso(), data })
}
