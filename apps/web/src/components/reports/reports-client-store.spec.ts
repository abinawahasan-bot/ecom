import { describe, expect, it } from 'vitest'
import { create } from 'zustand'
import { createReportsClientStore, listReportViews, listRunViews, getReportsStatsView, reportsClient } from './reports-client-store'
import { createReport, runReport } from '@/lib/reports/reports-service'

describe('reports client store', () => {
  it('starts empty', () => {
    const c = createReportsClientStore()
    expect(c.getState().query).toBe('')
  })

  it('create report adds view', () => {
    const c = createReportsClientStore()
    const r = createReport(c.store, { name: 'R1', description: 'd', category: 'sales', metrics: ['revenue'], dimensions: ['date'], grouping: 'day', filters: [], columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }], schedule: null, recipients: [], formats: ['csv'], createdBy: 'u1', isPublic: false, tags: [] })
    expect(listReportViews(c).find((x) => x.id === r.id)).toBeTruthy()
  })

  it('list run views empty', () => {
    const c = createReportsClientStore()
    expect(listRunViews(c).length).toBe(0)
  })

  it('run report adds run', () => {
    const c = createReportsClientStore()
    const r = createReport(c.store, { name: 'R1', description: '', category: 'sales', metrics: ['revenue'], dimensions: ['date'], grouping: 'day', filters: [], columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }], schedule: null, recipients: [], formats: ['csv'], createdBy: 'u1', isPublic: false, tags: [] })
    runReport(c.store, r.id, 'csv')
    expect(listRunViews(c).length).toBe(1)
  })

  it('get stats view', () => {
    const c = createReportsClientStore()
    const s = getReportsStatsView(c)
    expect(s.totalReports).toBe(0)
  })

  it('reset state', () => {
    const c = createReportsClientStore()
    c.getState().setQuery('x')
    c.getState().reset()
    expect(c.getState().query).toBe('')
  })

  it('filters apply', () => {
    const c = createReportsClientStore()
    createReport(c.store, { name: 'R1', description: 'foo', category: 'sales', metrics: ['revenue'], dimensions: ['date'], grouping: 'day', filters: [], columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }], schedule: null, recipients: [], formats: ['csv'], createdBy: 'u1', isPublic: false, tags: [] })
    c.getState().setQuery('R1')
    expect(listReportViews(c).length).toBe(1)
    c.getState().setStatusFilter('archived')
    expect(listReportViews(c).length).toBe(0)
  })

  it('dialog state', () => {
    const c = createReportsClientStore()
    c.getState().openCreate()
    expect(c.getState().isCreateOpen).toBe(true)
    c.getState().closeCreate()
    expect(c.getState().isCreateOpen).toBe(false)
  })

  it('singleton reportsClient exists', () => {
    expect(reportsClient).toBeTruthy()
  })

  it('z helper compile', () => {
    const z = create<{ a: number; setA: (n: number) => void }>((set) => ({ a: 0, setA: (a) => set({ a }) }))
    z.getState().setA(5)
    expect(z.getState().a).toBe(5)
  })
})
