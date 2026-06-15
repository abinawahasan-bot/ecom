import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

vi.mock('@/lib/reports/reports-route-store', () => ({ getReportsStore: () => (globalThis as { __reportsStore__?: unknown }).__reportsStore__, setReportsStore: () => undefined, resetReportsStore: () => undefined }))

function fresh() { return { reports: new Map(), runs: new Map(), snapshots: new Map(), reportSequence: 0, runSequence: 0, snapshotSequence: 0, events: [] } }
function req(url: string, body?: unknown) { return new NextRequest(url, { method: body ? 'POST' : 'GET', body: body ? (JSON.stringify(body) as never) : null }) }

beforeEach(() => { ;(globalThis as { __reportsStore__?: unknown }).__reportsStore__ = fresh() })
afterEach(() => { delete (globalThis as { __reportsStore__?: unknown }).__reportsStore__ })

describe('reports API', () => {
  it('GET empty', async () => {
    const res = await GET(req('http://x'))
    expect(res.status).toBe(200)
  })
  it('POST creates', async () => {
    const res = await POST(req('http://x', { name: 'R1', description: 'd', category: 'sales', metrics: ['revenue'], dimensions: ['date'], grouping: 'day', filters: [], columns: [{ field: 'x', label: 'X', aggregation: 'sum', format: 'number', visible: true }], schedule: null, recipients: [], formats: ['csv'], createdBy: 'u1', isPublic: false, tags: [] }))
    expect(res.status).toBe(201)
  })
  it('POST 400 on bad input', async () => {
    const res = await POST(req('http://x', { name: '' }))
    expect(res.status).toBe(400)
  })
  it('GET filters', async () => {
    await GET(req('http://x?status=draft'))
    await GET(req('http://x?category=sales'))
    await GET(req('http://x?search=foo'))
  })
})
