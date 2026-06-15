'use client'
import { create } from 'zustand'
import { createReportsStore, listAllReports, listAllRuns, listRunsForReport, getReportStats } from '@/lib/reports/reports-service'
import type { ReportDefinition, ReportRun, ReportStats, ReportStore } from '@/lib/reports/reports-types'

export interface ReportView {
  id: string
  name: string
  description: string
  category: string
  status: string
  metricCount: number
  formatCount: number
  scheduled: boolean
  updatedAt: string
  createdBy: string
}

export interface RunView {
  id: string
  reportId: string
  reportName: string
  status: string
  format: string
  startedAt: string
  completedAt: string
  durationMs: number
  rowCount: number
  bytes: number
  errorMessage: string
}

export interface ReportsState {
  query: string
  statusFilter: string
  categoryFilter: string
  selectedReportId: string | null
  selectedRunId: string | null
  isCreateOpen: boolean
  isRunDialogOpen: boolean
  isScheduleOpen: boolean
}

export interface ReportsActions {
  setQuery: (q: string) => void
  setStatusFilter: (s: string) => void
  setCategoryFilter: (c: string) => void
  selectReport: (id: string | null) => void
  selectRun: (id: string | null) => void
  openCreate: () => void
  closeCreate: () => void
  openRunDialog: () => void
  closeRunDialog: () => void
  openSchedule: () => void
  closeSchedule: () => void
  reset: () => void
}

export type ReportsStoreShape = ReportStore & { _reportView: Map<string, ReportView>; _runView: Map<string, RunView> }

function toReportView(r: ReportDefinition): ReportView {
  return { id: r.id, name: r.name, description: r.description, category: r.category, status: r.status, metricCount: r.metrics.length, formatCount: r.formats.length, scheduled: r.status === 'scheduled', updatedAt: r.updatedAt, createdBy: r.createdBy }
}

function toRunView(run: ReportRun, reportName: string): RunView {
  return { id: run.id, reportId: run.reportId, reportName, status: run.status, format: run.format, startedAt: run.startedAt, completedAt: run.completedAt ?? '', durationMs: run.durationMs, rowCount: run.rowCount, bytes: run.bytes, errorMessage: run.errorMessage ?? '' }
}

function rebuildViews(store: ReportsStoreShape): void {
  store._reportView.clear()
  store._runView.clear()
  for (const r of store.reports.values()) store._reportView.set(r.id, toReportView(r))
  for (const run of store.runs.values()) {
    const rep = store.reports.get(run.reportId)
    store._runView.set(run.id, toRunView(run, rep?.name ?? run.reportId))
  }
}

export interface ReportsClientStore {
  getState: () => ReportsState & ReportsActions
  setState: (partial: Partial<ReportsState>) => void
  subscribe: (listener: (s: ReportsState & ReportsActions, prev: ReportsState & ReportsActions) => void) => () => void
  store: ReportsStoreShape
}

export const createReportsClientStore = (): ReportsClientStore => {
  const z = create<ReportsState & ReportsActions>((set) => ({
    query: '',
    statusFilter: 'all',
    categoryFilter: 'all',
    selectedReportId: null,
    selectedRunId: null,
    isCreateOpen: false,
    isRunDialogOpen: false,
    isScheduleOpen: false,
    setQuery: (query) => set({ query }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setCategoryFilter: (categoryFilter) => set({ categoryFilter }),
    selectReport: (selectedReportId) => set({ selectedReportId }),
    selectRun: (selectedRunId) => set({ selectedRunId }),
    openCreate: () => set({ isCreateOpen: true }),
    closeCreate: () => set({ isCreateOpen: false }),
    openRunDialog: () => set({ isRunDialogOpen: true }),
    closeRunDialog: () => set({ isRunDialogOpen: false }),
    openSchedule: () => set({ isScheduleOpen: true }),
    closeSchedule: () => set({ isScheduleOpen: false }),
    reset: () => set({ query: '', statusFilter: 'all', categoryFilter: 'all', selectedReportId: null, selectedRunId: null, isCreateOpen: false, isRunDialogOpen: false, isScheduleOpen: false }),
  }))
  const store: ReportsStoreShape = { ...createReportsStore(), _reportView: new Map(), _runView: new Map() }
  return { getState: () => z.getState(), setState: (p) => z.setState(p as never), subscribe: (l) => z.subscribe(l as never), store }
}

export const reportsClient = createReportsClientStore()

export function listReportViews(client: ReportsClientStore): ReportView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._reportView.values())
  if (s.statusFilter !== 'all') items = items.filter((r) => r.status === s.statusFilter)
  if (s.categoryFilter !== 'all') items = items.filter((r) => r.category === s.categoryFilter)
  if (s.query) {
    const q = s.query.toLowerCase()
    items = items.filter((r) => r.name.toLowerCase().includes(q) || r.description.toLowerCase().includes(q))
  }
  return items.sort((a, b) => a.name.localeCompare(b.name))
}

export function listRunViews(client: ReportsClientStore): RunView[] {
  rebuildViews(client.store)
  return Array.from(client.store._runView.values()).sort((a, b) => b.startedAt.localeCompare(a.startedAt))
}

export function getReportsStatsView(client: ReportsClientStore): ReportStats {
  return getReportStats(client.store)
}

export { listAllReports, listAllRuns, listRunsForReport }
