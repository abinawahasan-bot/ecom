import { REPORTS_CONFIG } from './reports-config'
import { ReportConflictError, ReportStateError, ReportValidationError } from './reports-errors'
import { appendEvent, assertFound, assertUnique, generateId, getReport, isReportStatusTransitionAllowed, isRunStatusTransitionAllowed, isValidRunStatus, listActiveReports, listAllReports, listAllRuns, listRunsForReport, nowIso, validateReportDefinitionInput } from './reports-helpers'
import { createReportsStore } from './reports-store'
import type { CreateReportDefinitionInput, ReportDefinition, ReportRow, ReportRun, ReportRunStatus, ReportSnapshot, ReportStats, ReportStore, UpdateReportDefinitionInput } from './reports-types'

export { createReportsStore }

export function createReport(store: ReportStore, input: CreateReportDefinitionInput): ReportDefinition {
  validateReportDefinitionInput(input)
  assertUnique(listAllReports(store), (r) => r.name === input.name, `Report with name '${input.name}' already exists`)
  store.reportSequence += 1
  const now = nowIso()
  const r: ReportDefinition = {
    id: generateId('rep'),
    name: input.name,
    description: input.description,
    category: input.category,
    status: 'draft',
    metrics: [...input.metrics],
    dimensions: [...input.dimensions],
    grouping: input.grouping,
    filters: input.filters.map((f) => ({ ...f })),
    columns: input.columns.map((c) => ({ ...c })),
    schedule: input.schedule ? { ...input.schedule } : null,
    recipients: input.recipients.map((r) => ({ ...r, channels: [...r.channels] })),
    formats: [...input.formats],
    createdBy: input.createdBy,
    isPublic: input.isPublic,
    tags: [...input.tags],
    createdAt: now,
    updatedAt: now,
  }
  store.reports.set(r.id, r)
  appendEvent(store, 'report.created', { id: r.id, name: r.name, category: r.category })
  return r
}

export function updateReport(store: ReportStore, id: string, patch: UpdateReportDefinitionInput): ReportDefinition {
  const r = assertFound(getReport(store, id), 'Report', id) as ReportDefinition
  if (patch.name !== undefined) {
    if (!patch.name.trim()) throw new ReportValidationError('Name is required', 'name')
    if (patch.name !== r.name) assertUnique(listAllReports(store), (x) => x.id !== id && x.name === patch.name, `Report with name '${patch.name}' already exists`)
    r.name = patch.name
  }
  if (patch.description !== undefined) r.description = patch.description
  if (patch.status !== undefined && patch.status !== r.status) {
    if (!isReportStatusTransitionAllowed(r.status, patch.status)) throw new ReportStateError(`Cannot transition report from '${r.status}' to '${patch.status}'`, 'status')
    r.status = patch.status
  }
  if (patch.metrics !== undefined) r.metrics = [...patch.metrics]
  if (patch.dimensions !== undefined) r.dimensions = [...patch.dimensions]
  if (patch.grouping !== undefined) r.grouping = patch.grouping
  if (patch.filters !== undefined) r.filters = patch.filters.map((f) => ({ ...f }))
  if (patch.columns !== undefined) r.columns = patch.columns.map((c) => ({ ...c }))
  if (patch.schedule !== undefined) r.schedule = patch.schedule ? { ...patch.schedule } : null
  if (patch.recipients !== undefined) r.recipients = patch.recipients.map((rc) => ({ ...rc, channels: [...rc.channels] }))
  if (patch.formats !== undefined) r.formats = [...patch.formats]
  if (patch.isPublic !== undefined) r.isPublic = patch.isPublic
  if (patch.tags !== undefined) r.tags = [...patch.tags]
  r.updatedAt = nowIso()
  appendEvent(store, 'report.updated', { id: r.id, name: r.name })
  return r
}

export function deleteReport(store: ReportStore, id: string): void {
  const r = assertFound(getReport(store, id), 'Report', id) as ReportDefinition
  if (r.status === 'running') throw new ReportStateError('Cannot delete a running report', 'status')
  const activeRuns = listRunsForReport(store, id).filter((x) => x.status === 'running' || x.status === 'queued')
  if (activeRuns.length > 0) throw new ReportStateError('Cannot delete a report with active runs', 'status')
  store.reports.delete(id)
  for (const run of listRunsForReport(store, id)) { store.runs.delete(run.id) }
  for (const [sid, s] of store.snapshots) { if (s.reportId === id) store.snapshots.delete(sid) }
  appendEvent(store, 'report.deleted', { id })
}

export function archiveReport(store: ReportStore, id: string): ReportDefinition {
  return updateReport(store, id, { status: 'archived' })
}

export function scheduleReport(store: ReportStore, id: string, schedule: ReportDefinition['schedule']): ReportDefinition {
  return updateReport(store, id, { status: 'scheduled', schedule })
}

export function unscheduleReport(store: ReportStore, id: string): ReportDefinition {
  return updateReport(store, id, { status: 'draft', schedule: null })
}

export function transitionReport(store: ReportStore, id: string, to: ReportDefinition['status']): ReportDefinition {
  return updateReport(store, id, { status: to })
}

export function runReport(store: ReportStore, id: string, format: ReportDefinition['formats'][number], triggeredBy: 'manual' | 'schedule' | 'api' | 'webhook' = 'manual'): ReportRun {
  const r = assertFound(getReport(store, id), 'Report', id) as ReportDefinition
  if (!r.formats.includes(format)) throw new ReportValidationError(`Format '${format}' not enabled for this report`, 'format')
  if (r.status === 'archived') throw new ReportStateError('Cannot run an archived report', 'status')
  const activeRuns = listAllRuns(store).filter((x) => x.status === 'running' || x.status === 'queued')
  if (activeRuns.length >= REPORTS_CONFIG.maxConcurrentRuns) throw new ReportConflictError('Max concurrent runs reached', 'runs')
  store.runSequence += 1
  const now = nowIso()
  const run: ReportRun = {
    id: generateId('run'),
    reportId: id,
    status: 'queued',
    startedAt: now,
    durationMs: 0,
    rowCount: 0,
    bytes: 0,
    triggeredBy,
    format,
  }
  store.runs.set(run.id, run)
  appendEvent(store, 'report.run_queued', { runId: run.id, reportId: id, format, triggeredBy })
  return run
}

export function transitionRun(store: ReportStore, runId: string, to: ReportRunStatus): ReportRun {
  if (!isValidRunStatus(to)) throw new ReportValidationError(`Invalid run status: ${to}`, 'status')
  const run = assertFound(store.runs.get(runId), 'ReportRun', runId) as ReportRun
  if (!isRunStatusTransitionAllowed(run.status, to)) throw new ReportStateError(`Cannot transition run from '${run.status}' to '${to}'`, 'status')
  run.status = to
  if (to === 'succeeded' || to === 'failed' || to === 'cancelled') {
    const startedMs = new Date(run.startedAt).getTime()
    run.completedAt = nowIso()
    run.durationMs = Date.now() - startedMs
  }
  appendEvent(store, 'report.run_status_changed', { runId, status: to })
  return run
}

export function completeRun(store: ReportStore, runId: string, rowCount: number, bytes: number, outputUrl?: string): ReportRun {
  const run = transitionRun(store, runId, 'succeeded') as ReportRun
  run.rowCount = rowCount
  run.bytes = bytes
  if (outputUrl) run.outputUrl = outputUrl
  return run
}

export function failRun(store: ReportStore, runId: string, errorMessage: string): ReportRun {
  const run = transitionRun(store, runId, 'failed') as ReportRun
  run.errorMessage = errorMessage
  return run
}

export function cancelRun(store: ReportStore, runId: string): ReportRun {
  return transitionRun(store, runId, 'cancelled')
}

export function generateSnapshot(store: ReportStore, runId: string, periodStart: string, periodEnd: string, rows: ReportRow[], generatedBy: string, format: ReportDefinition['formats'][number]): ReportSnapshot {
  const run = assertFound(store.runs.get(runId), 'ReportRun', runId) as ReportRun
  if (run.status !== 'succeeded') throw new ReportStateError('Snapshot can only be generated from a succeeded run', 'status')
  let totalRevenue = 0
  let totalOrders = 0
  const totals: Record<string, number> = {}
  for (const row of rows) {
    for (const [k, v] of Object.entries(row.metrics)) {
      totals[k] = (totals[k] ?? 0) + v
      if (k === 'revenue') totalRevenue += v
      if (k === 'orders') totalOrders += v
    }
  }
  store.snapshotSequence += 1
  const snap: ReportSnapshot = {
    id: generateId('snp'),
    reportId: run.reportId,
    runId,
    generatedAt: nowIso(),
    periodStart,
    periodEnd,
    totalRows: rows.length,
    totalRevenue,
    totalOrders,
    totals,
    rows: rows.map((r) => ({ ...r, values: { ...r.values }, metrics: { ...r.metrics } })),
    metadata: { generatedBy, format, fileSize: 0 },
  }
  store.snapshots.set(snap.id, snap)
  appendEvent(store, 'report.snapshot_generated', { snapshotId: snap.id, reportId: run.reportId, runId, totalRows: snap.totalRows })
  return snap
}

export function getSnapshot(store: ReportStore, id: string): ReportSnapshot | undefined { return store.snapshots.get(id) }

export function getReportStats(store: ReportStore): ReportStats {
  const reports = listAllReports(store)
  const runs = listAllRuns(store)
  const byStatus: Record<string, number> = { draft: 0, scheduled: 0, running: 0, completed: 0, failed: 0, archived: 0 }
  for (const r of reports) byStatus[r.status] = (byStatus[r.status] ?? 0) + 1
  const byCategory: Record<string, number> = {}
  for (const r of reports) byCategory[r.category] = (byCategory[r.category] ?? 0) + 1
  const byFormat: Record<string, number> = {}
  for (const r of reports) for (const f of r.formats) byFormat[f] = (byFormat[f] ?? 0) + 1
  const runsByStatus: Record<string, number> = { queued: 0, running: 0, succeeded: 0, failed: 0, cancelled: 0 }
  for (const r of runs) runsByStatus[r.status] = (runsByStatus[r.status] ?? 0) + 1
  const completed = runs.filter((r) => r.status === 'succeeded')
  const averageRunMs = completed.length > 0 ? Math.round(completed.reduce((a, b) => a + b.durationMs, 0) / completed.length) : 0
  const oneDayAgo = Date.now() - 86400000
  const recentRuns = runs.filter((r) => new Date(r.startedAt).getTime() >= oneDayAgo).length
  const failedRuns = runs.filter((r) => r.status === 'failed').length
  const totalBytesGenerated = runs.reduce((a, b) => a + b.bytes, 0)
  return {
    totalReports: reports.length,
    byStatus: byStatus as ReportStats['byStatus'],
    byCategory: byCategory as ReportStats['byCategory'],
    byFormat: byFormat as ReportStats['byFormat'],
    totalRuns: runs.length,
    runsByStatus: runsByStatus as ReportStats['runsByStatus'],
    scheduled: reports.filter((r) => r.status === 'scheduled').length,
    recentRuns,
    failedRuns,
    averageRunMs,
    totalBytesGenerated,
  }
}

export { listActiveReports, listAllReports, listAllRuns, listRunsForReport }
export { getReport }
export function getRun(store: ReportStore, runId: string): ReportRun | undefined { return store.runs.get(runId) }
