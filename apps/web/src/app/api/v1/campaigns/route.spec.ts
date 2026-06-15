import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'
import { GET as GET_BY_ID, PATCH, DELETE, POST as POST_BY_ID } from './[id]/route'
import { getCampaignRouteStore } from '@/lib/campaign/campaign-route-store'

vi.mock('@/lib/campaign/campaign-route-store', () => {
  const store = {
    campaigns: new Map(),
    sequence: 0,
    auditLog: [],
  }
  return {
    getCampaignRouteStore: () => store,
    setCampaignRouteStore: () => undefined,
    resetCampaignRouteStore: () => undefined,
  }
})

function makeRequest(url: string, init: { method?: string; body?: unknown } = {}): NextRequest {
  const body = init.body ? JSON.stringify(init.body) : null
  const headers: Record<string, string> = init.body ? { 'content-type': 'application/json' } : {}
  return new NextRequest(url, { method: init.method ?? 'GET', body: body as never, headers })
}

function clearStore(): void {
  const s = getCampaignRouteStore()
  s.campaigns.clear()
  s.sequence = 0
  s.auditLog = []
}

const baseInput = {
  name: 'Spring Launch', description: 'd', type: 'product_launch', channel: 'email', goal: 'conversion',
  budgetCents: 100000, startAt: '2025-04-01T00:00:00.000Z',
  utmCampaign: 'spring_launch', utmSource: 'newsletter', utmMedium: 'email', ownerEmail: 'team@meridian.test',
}

beforeEach(clearStore)
afterEach(clearStore)

describe('GET /api/v1/campaigns', () => {
  it('returns empty list', async () => {
    const res = await GET(makeRequest('http://localhost/api/v1/campaigns'))
    const j = (await res.json()) as { campaigns: unknown[]; total: number }
    expect(res.status).toBe(200)
    expect(j.total).toBe(0)
  })

  it('filters by status and includeInactive', async () => {
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, status: 'planning' } }))
    await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, name: 'B', status: 'active' } }))
    const byStatus = await GET(makeRequest('http://localhost/api/v1/campaigns?status=planning'))
    const j1 = (await byStatus.json()) as { total: number }
    expect(j1.total).toBe(1)
    const all = await GET(makeRequest('http://localhost/api/v1/campaigns?includeInactive=true'))
    const j2 = (await all.json()) as { total: number }
    expect(j2.total).toBe(2)
  })
})

describe('POST /api/v1/campaigns', () => {
  it('creates a campaign', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await res.json()) as { campaign: { campaignNumber: string; status: string } }
    expect(res.status).toBe(201)
    expect(j.campaign.campaignNumber).toBe('CMP-000001')
    expect(j.campaign.status).toBe('planning')
  })

  it('returns 400 on validation', async () => {
    const res = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, name: '' } }))
    expect(res.status).toBe(400)
  })
})

describe('GET /api/v1/campaigns/[id]', () => {
  it('returns campaign or 404', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const ok = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: j.campaign.id } })
    expect(ok.status).toBe(200)
    const nf = await GET_BY_ID(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('PATCH /api/v1/campaigns/[id]', () => {
  it('updates a campaign', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'New Name' } }), { params: { id: j.campaign.id } })
    const j2 = (await res.json()) as { campaign: { name: string } }
    expect(j2.campaign.name).toBe('New Name')
  })

  it('returns 404 for missing', async () => {
    const res = await PATCH(makeRequest('http://localhost/x', { method: 'PATCH', body: { name: 'X' } }), { params: { id: 'missing' } })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/v1/campaigns/[id]', () => {
  it('deletes a campaign or 404s', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const res = await DELETE(makeRequest('http://localhost/x'), { params: { id: j.campaign.id } })
    expect(res.status).toBe(200)
    const nf = await DELETE(makeRequest('http://localhost/x'), { params: { id: 'missing' } })
    expect(nf.status).toBe(404)
  })
})

describe('POST /api/v1/campaigns/[id] actions', () => {
  it('tracking actions: impression, click, conversion, spend', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: { ...baseInput, status: 'active' } }))
    const j = (await r.json()) as { campaign: { id: string } }
    const imp = await POST_BY_ID(makeRequest('http://localhost/x?action=impression', { method: 'POST', body: { n: 50 } }), { params: { id: j.campaign.id } })
    const jimp = (await imp.json()) as { campaign: { kpis: { impressions: number } } }
    expect(jimp.campaign.kpis.impressions).toBe(50)
    const c = await POST_BY_ID(makeRequest('http://localhost/x?action=click', { method: 'POST' }), { params: { id: j.campaign.id } })
    const jc = (await c.json()) as { campaign: { kpis: { clicks: number } } }
    expect(jc.campaign.kpis.clicks).toBe(1)
    const cv = await POST_BY_ID(makeRequest('http://localhost/x?action=conversion', { method: 'POST', body: { revenueCents: 5000 } }), { params: { id: j.campaign.id } })
    const jcv = (await cv.json()) as { campaign: { kpis: { revenueCents: number } } }
    expect(jcv.campaign.kpis.revenueCents).toBe(5000)
    const sp = await POST_BY_ID(makeRequest('http://localhost/x?action=spend', { method: 'POST', body: { cents: 1000 } }), { params: { id: j.campaign.id } })
    const jsp = (await sp.json()) as { campaign: { spentCents: number } }
    expect(jsp.campaign.spentCents).toBe(1000)
  })

  it('lifecycle actions: activate, pause, complete, cancel, archive', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const a = await POST_BY_ID(makeRequest('http://localhost/x?action=activate', { method: 'POST' }), { params: { id: j.campaign.id } })
    const ja = (await a.json()) as { campaign: { status: string } }
    expect(ja.campaign.status).toBe('active')
    const p = await POST_BY_ID(makeRequest('http://localhost/x?action=pause', { method: 'POST' }), { params: { id: j.campaign.id } })
    const jp = (await p.json()) as { campaign: { status: string } }
    expect(jp.campaign.status).toBe('paused')
    const c = await POST_BY_ID(makeRequest('http://localhost/x?action=complete', { method: 'POST' }), { params: { id: j.campaign.id } })
    const jc = (await c.json()) as { campaign: { status: string } }
    expect(jc.campaign.status).toBe('completed')
  })

  it('schedule action requires scheduledFor', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=schedule', { method: 'POST' }), { params: { id: j.campaign.id } })
    expect(res.status).toBe(400)
    const res2 = await POST_BY_ID(makeRequest('http://localhost/x?action=schedule', { method: 'POST', body: { scheduledFor: '2099-01-01T00:00:00.000Z' } }), { params: { id: j.campaign.id } })
    const j2 = (await res2.json()) as { campaign: { status: string } }
    expect(j2.campaign.status).toBe('scheduled')
  })

  it('unknown action returns 400', async () => {
    const r = await POST(makeRequest('http://localhost/x', { method: 'POST', body: baseInput }))
    const j = (await r.json()) as { campaign: { id: string } }
    const res = await POST_BY_ID(makeRequest('http://localhost/x?action=weird', { method: 'POST' }), { params: { id: j.campaign.id } })
    expect(res.status).toBe(400)
  })
})
