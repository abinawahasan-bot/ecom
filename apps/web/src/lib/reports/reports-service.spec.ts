import { beforeEach, describe, expect, it } from 'vitest'
import { createReportsStore } from './reports-store'
import { archiveReport, cancelRun, completeRun, createReport, deleteReport, failRun, generateSnapshot, getReportStats, listAllReports, listAllRuns, listRunsForReport, runReport, scheduleReport, transitionReport, transitionRun, unscheduleReport, updateReport } from './reports-service'
import { ReportConflictError, ReportNotFoundError, ReportStateError, ReportValidationError } from './reports-errors'

const baseInput = { name: 'R1', description: 'Daily sales', category: 'sales' as const, metrics: ['revenue', 'orders'] as ('revenue' | 'orders')[], dimensions: ['date'] as ('date' | 'product')[], grouping: 'day' as const, filters: [], columns: [{ field: 'date', label: 'Date', aggregation: 'sum' as const, format: 'date' as const, visible: true }], schedule: null, recipients: [], formats: ['csv'] as ('csv' | 'pdf')[], createdBy: 'u1', isPublic: false, tags: ['sales'] }

let store: ReturnType<typeof createReportsStore>

beforeEach(() => { store = createReportsStore() })

describe('createReport', () => {
  it('creates', () => {
    const r = createReport(store, baseInput)
    expect(r.id).toBeTruthy()
    expect(r.status).toBe('draft')
  })
  it('duplicate name throws', () => {
    createReport(store, baseInput)
    expect(() => createReport(store, baseInput)).toThrow(ReportConflictError)
  })
  it('invalid throws', () => {
    expect(() => createReport(store, { ...baseInput, name: '' })).toThrow(ReportValidationError)
  })
})

describe('updateReport', () => {
  it('updates', () => {
    const r = createReport(store, baseInput)
    const u = updateReport(store, r.id, { name: 'R2' })
    expect(u.name).toBe('R2')
  })
  it('not found', () => {
    expect(() => updateReport(store, 'nope', { name: 'x' })).toThrow(ReportNotFoundError)
  })
  it('status transition', () => {
    const r = createReport(store, baseInput)
    const u = updateReport(store, r.id, { status: 'archived' })
    expect(u.status).toBe('archived')
  })
  it('invalid status transition', () => {
    const r = createReport(store, baseInput)
    expect(() => updateReport(store, r.id, { status: 'completed' })).toThrow(ReportStateError)
  })
  it('empty name', () => {
    const r = createReport(store, baseInput)
    expect(() => updateReport(store, r.id, { name: '' })).toThrow(ReportValidationError)
  })
  it('duplicate name', () => {
    createReport(store, baseInput)
    const r2 = createReport(store, { ...baseInput, name: 'R2' })
    expect(() => updateReport(store, r2.id, { name: 'R1' })).toThrow(ReportConflictError)
  })
})

describe('deleteReport', () => {
  it('deletes', () => {
    const r = createReport(store, baseInput)
    deleteReport(store, r.id)
    expect(listAllReports(store).length).toBe(0)
  })
  it('not found', () => { expect(() => deleteReport(store, 'x')).toThrow(ReportNotFoundError) })
  it('cannot delete running', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    expect(() => deleteReport(store, r.id)).toThrow(ReportStateError)
  })
  it('cascades runs and snapshots', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    completeRun(store, run.id, 100, 1024)
    generateSnapshot(store, run.id, '2024-01-01', '2024-12-31', [{ dimension: 'date', values: {}, metrics: { revenue: 100, orders: 10 }, date: '2024-01-01' }], 'u1', 'csv')
    deleteReport(store, r.id)
    expect(listAllRuns(store).length).toBe(0)
    expect(store.snapshots.size).toBe(0)
  })
})

describe('archiveReport', () => {
  it('archives', () => {
    const r = createReport(store, baseInput)
    const a = archiveReport(store, r.id)
    expect(a.status).toBe('archived')
  })
})

describe('schedule', () => {
  it('schedules', () => {
    const r = createReport(store, baseInput)
    const s = scheduleReport(store, r.id, { frequency: 'daily', hourOfDay: 9, timezone: 'UTC' })
    expect(s.status).toBe('scheduled')
    expect(s.schedule).toBeTruthy()
  })
  it('unschedules', () => {
    const r = createReport(store, baseInput)
    scheduleReport(store, r.id, { frequency: 'daily', hourOfDay: 9, timezone: 'UTC' })
    const u = unscheduleReport(store, r.id)
    expect(u.status).toBe('draft')
    expect(u.schedule).toBeNull()
  })
})

describe('transitionReport', () => {
  it('transitions', () => {
    const r = createReport(store, baseInput)
    const t = transitionReport(store, r.id, 'running')
    expect(t.status).toBe('running')
  })
})

describe('runReport', () => {
  it('creates run', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    expect(run.status).toBe('queued')
    expect(run.format).toBe('csv')
  })
  it('disabled format throws', () => {
    const r = createReport(store, baseInput)
    expect(() => runReport(store, r.id, 'pdf')).toThrow(ReportValidationError)
  })
  it('archived cannot run', () => {
    const r = createReport(store, baseInput)
    archiveReport(store, r.id)
    expect(() => runReport(store, r.id, 'csv')).toThrow(ReportStateError)
  })
  it('not found', () => {
    expect(() => runReport(store, 'x', 'csv')).toThrow(ReportNotFoundError)
  })
})

describe('run lifecycle', () => {
  it('transition run', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    const done = completeRun(store, run.id, 100, 1024)
    expect(done.status).toBe('succeeded')
    expect(done.rowCount).toBe(100)
  })
  it('cancel run', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    const c = cancelRun(store, run.id)
    expect(c.status).toBe('cancelled')
  })
  it('fail run', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    const f = failRun(store, run.id, 'oops')
    expect(f.status).toBe('failed')
    expect(f.errorMessage).toBe('oops')
  })
  it('invalid transition', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    expect(() => transitionRun(store, run.id, 'succeeded')).toThrow(ReportStateError)
  })
})

describe('generateSnapshot', () => {
  it('generates', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    completeRun(store, run.id, 100, 1024)
    const s = generateSnapshot(store, run.id, '2024-01-01', '2024-12-31', [{ dimension: 'date', values: {}, metrics: { revenue: 100, orders: 10 }, date: '2024-01-01' }], 'u1', 'csv')
    expect(s.totalRevenue).toBe(100)
    expect(s.totalOrders).toBe(10)
  })
  it('not succeeded', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    expect(() => generateSnapshot(store, run.id, '2024-01-01', '2024-12-31', [], 'u1', 'csv')).toThrow(ReportStateError)
  })
  it('run not found', () => {
    expect(() => generateSnapshot(store, 'x', '2024-01-01', '2024-12-31', [], 'u1', 'csv')).toThrow(ReportNotFoundError)
  })
})

describe('lists', () => {
  it('listAllReports', () => {
    createReport(store, baseInput)
    createReport(store, { ...baseInput, name: 'R2' })
    expect(listAllReports(store).length).toBe(2)
  })
  it('listAllRuns', () => {
    const r = createReport(store, baseInput)
    runReport(store, r.id, 'csv')
    expect(listAllRuns(store).length).toBe(1)
  })
  it('listRunsForReport', () => {
    const r1 = createReport(store, baseInput)
    const r2 = createReport(store, { ...baseInput, name: 'R2' })
    runReport(store, r1.id, 'csv')
    runReport(store, r2.id, 'csv')
    expect(listRunsForReport(store, r1.id).length).toBe(1)
  })
})

describe('getReportStats', () => {
  it('empty', () => {
    const s = getReportStats(store)
    expect(s.totalReports).toBe(0)
  })
  it('populated', () => {
    const r = createReport(store, baseInput)
    const run = runReport(store, r.id, 'csv')
    transitionRun(store, run.id, 'running')
    completeRun(store, run.id, 100, 1024)
    const s = getReportStats(store)
    expect(s.totalReports).toBe(1)
    expect(s.totalRuns).toBe(1)
    expect(s.runsByStatus.succeeded).toBe(1)
  })
})
