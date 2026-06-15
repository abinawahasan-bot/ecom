import { generateId, nowIso } from './reports-helpers'
import type { ReportStore } from './reports-types'

export function createReportsStore(): ReportStore {
  return {
    reports: new Map(),
    runs: new Map(),
    snapshots: new Map(),
    reportSequence: 0,
    runSequence: 0,
    snapshotSequence: 0,
    events: [],
  }
}

export function getOrCreateReportsStore(): ReportStore {
  const g = globalThis as { __reportsStore__?: ReportStore }
  if (!g.__reportsStore__) g.__reportsStore__ = createReportsStore()
  return g.__reportsStore__
}

export function setReportsStore(store: ReportStore): void { (globalThis as { __reportsStore__?: ReportStore }).__reportsStore__ = store }
export function resetReportsStore(): void { (globalThis as { __reportsStore__?: ReportStore }).__reportsStore__ = createReportsStore() }
export function getReportsStore(): ReportStore { return getOrCreateReportsStore() }
void generateId; void nowIso
