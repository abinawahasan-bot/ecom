import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, DELETE } from './[id]/route'
import { getAnalyticsRouteStore } from '@/lib/analytics/analytics-route-store'

vi.mock('@/lib/analytics/analytics-route-store', () => {
  const store = { kpis: new Map(), timeseries: new Map(), channels: new Map(), devices: new Map(), funnels: new Map(), sequence: 0, auditLog: [] }
  return { getAnalyticsRouteStore: () => store, setAnalyticsRouteStore: () => undefined, resetAnalyticsRouteStore: () => undefined }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getAnalyticsRouteStore()
  s.kpis.clear(); s.timeseries.clear(); s.channels.clear(); s.devices.clear(); s.funnels.clear()
  s.sequence = 0; s.auditLog = []
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/analytics', () => {
  it('returns empty + stats', async () => {
    const res = await GET(makeRequest('http://localhost/x'))
    const j = (await res.json()) as { kpis: unknown[]; stats: { totalKpis: number } }
    expect(res.status).toBe(200)
    expect(j.kpis).toEqual([])
    expect(j.stats.totalKpis).toBe(0)
  })
})

describe('POST /api/v1/analytics', () => {
  it('records kpi', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'kpi', data: { metric: 'revenue', period: 'month', value: 100, previousValue: 80 } } }))
    expect(res.status).toBe(201)
  })
  it('records channel and device and funnel and timeseries', async () => {
    let r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'channel', data: { channel: 'direct', sessions: 100, orders: 5, revenue: 500 } } }))
    expect(r.status).toBe(201)
    r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'device', data: { device: 'mobile', sessions: 100, orders: 5, bounceRate: 0.3 } } }))
    expect(r.status).toBe(201)
    r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'funnel', data: { goal: 'complete_order', stepNumber: 1, stepLabel: 'Visit', visitors: 1000 } } }))
    expect(r.status).toBe(201)
    r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'timeseries', data: { metric: 'revenue', period: 'day', bucket: '2025-01-01', value: 100 } } }))
    expect(r.status).toBe(201)
  })
  it('returns 400 for invalid kind', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'weird', data: {} } }))
    expect(res.status).toBe(400)
  })
  it('returns 400 on validation', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'kpi', data: { metric: 'xx', period: 'month', value: 1 } } }))
    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/analytics/[id]', () => {
  it('returns 404', async () => {
    const res = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'nope' } })
    expect(res.status).toBe(404)
  })
  it('returns kpi or channel', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'kpi', data: { metric: 'revenue', period: 'month', value: 100 } } }))
    const j = (await r.json()) as { item: { id: string } }
    const ok = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(ok.status).toBe(200)
  })
})

describe('DELETE /api/v1/analytics/[id]', () => {
  it('deletes or 404s', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { kind: 'kpi', data: { metric: 'revenue', period: 'month', value: 100 } } }))
    const j = (await r.json()) as { item: { id: string } }
    const ok = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.item.id } })
    expect(ok.status).toBe(200)
    const nf = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'nope' } })
    expect(nf.status).toBe(404)
  })
})
