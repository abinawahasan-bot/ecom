import { describe, expect, it } from 'vitest'
import {
  appendCampaignEvent,
  createCampaignStore,
  getCampaignById,
  isCampaignInWindow,
  listActiveCampaigns,
  listAllCampaigns,
  listCampaignsByBanner,
  listCampaignsByBlogPost,
  listCampaignsByChannel,
  listCampaignsByPage,
  listCampaignsBySegment,
  listCampaignsByStatus,
  nextCampaignSequence,
} from './campaign-store'
import type { Campaign } from './campaign-types'

function campaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    id: 'c1',
    campaignNumber: 'CMP-000001',
    name: 'Test',
    description: 'd',
    type: 'product_launch',
    status: 'planning',
    channel: 'email',
    goal: 'conversion',
    budgetCents: 100000,
    spentCents: 0,
    startAt: '2025-01-01T00:00:00.000Z',
    utmCampaign: 'test',
    utmSource: 'newsletter',
    utmMedium: 'email',
    tags: [],
    ownerEmail: 'owner@meridian.test',
    kpis: { impressions: 0, reach: 0, clicks: 0, conversions: 0, revenueCents: 0, unsubscribes: 0, shares: 0 },
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('campaign-store', () => {
  it('createCampaignStore empty', () => {
    const s = createCampaignStore()
    expect(s.campaigns.size).toBe(0)
    expect(s.sequence).toBe(0)
    expect(s.auditLog).toEqual([])
  })

  it('nextCampaignSequence increments', () => {
    const s = createCampaignStore()
    expect(nextCampaignSequence(s)).toBe(1)
    expect(nextCampaignSequence(s)).toBe(2)
  })

  it('getCampaignById returns campaign or undefined', () => {
    const s = createCampaignStore()
    s.campaigns.set('a', campaign({ id: 'a' }))
    expect(getCampaignById(s, 'a')?.name).toBe('Test')
    expect(getCampaignById(s, 'x')).toBeUndefined()
  })

  it('listAllCampaigns sorts by createdAt desc', () => {
    const s = createCampaignStore()
    s.campaigns.set('a', campaign({ id: 'a', createdAt: '2025-01-01T00:00:00.000Z' }))
    s.campaigns.set('b', campaign({ id: 'b', createdAt: '2025-01-02T00:00:00.000Z' }))
    s.campaigns.set('c', campaign({ id: 'c', createdAt: '2024-12-31T00:00:00.000Z' }))
    expect(listAllCampaigns(s).map((c) => c.id)).toEqual(['b', 'a', 'c'])
  })

  it('listCampaignsByStatus / Channel / Segment / Banner / BlogPost / Page', () => {
    const s = createCampaignStore()
    s.campaigns.set('a', campaign({ id: 'a', status: 'active', channel: 'email', audienceSegmentId: 's1', assignedBannerId: 'b1', assignedBlogPostId: 'p1', assignedPageId: 'pg1' }))
    s.campaigns.set('b', campaign({ id: 'b', status: 'paused', channel: 'social' }))
    expect(listCampaignsByStatus(s, 'paused').length).toBe(1)
    expect(listCampaignsByChannel(s, 'social').length).toBe(1)
    expect(listCampaignsBySegment(s, 's1').length).toBe(1)
    expect(listCampaignsByBanner(s, 'b1').length).toBe(1)
    expect(listCampaignsByBlogPost(s, 'p1').length).toBe(1)
    expect(listCampaignsByPage(s, 'pg1').length).toBe(1)
  })

  it('listActiveCampaigns filters by status and window', () => {
    const s = createCampaignStore()
    s.campaigns.set('a', campaign({ id: 'a', status: 'active', startAt: '2025-01-01T00:00:00.000Z', endAt: '2025-12-31T00:00:00.000Z' }))
    s.campaigns.set('b', campaign({ id: 'b', status: 'paused' }))
    s.campaigns.set('c', campaign({ id: 'c', status: 'active', startAt: '2099-01-01T00:00:00.000Z' }))
    const at = '2025-06-01T00:00:00.000Z'
    expect(listActiveCampaigns(s, at).map((c) => c.id)).toEqual(['a'])
  })

  it('isCampaignInWindow boundary checks', () => {
    const c = campaign({ startAt: '2025-01-01T00:00:00.000Z', endAt: '2025-12-31T00:00:00.000Z' })
    expect(isCampaignInWindow(c, '2025-06-01T00:00:00.000Z')).toBe(true)
    expect(isCampaignInWindow(c, '2026-01-01T00:00:00.000Z')).toBe(false)
    const { endAt: _endAt, ...cInfinite } = c
    expect(isCampaignInWindow(cInfinite, '2025-06-01T00:00:00.000Z')).toBe(true)
    expect(isCampaignInWindow(c, '2024-12-31T00:00:00.000Z')).toBe(false)
  })

  it('appendCampaignEvent records audit entry', () => {
    const s = createCampaignStore()
    appendCampaignEvent(s, 'campaign.created', { id: 'x' })
    expect(s.auditLog.length).toBe(1)
    expect(s.auditLog[0]?.type).toBe('campaign.created')
    expect(s.auditLog[0]?.payload.id).toBe('x')
  })
})
