import { describe, expect, it } from 'vitest'
import { createCampaignStore, getCampaignById } from './campaign-store'
import {
  activateCampaign,
  archiveCampaign,
  autoCompleteCampaigns,
  cancelCampaign,
  completeCampaign,
  createCampaign,
  deleteCampaign,
  getCampaignStats,
  pauseCampaign,
  scheduleCampaign,
  trackCampaignClick,
  trackCampaignConversion,
  trackCampaignImpressions,
  trackCampaignSpend,
  updateCampaign,
} from './campaign-service'

const baseInput = {
  name: 'Spring Launch',
  description: 'Promo description',
  type: 'product_launch' as const,
  channel: 'email' as const,
  goal: 'conversion' as const,
  budgetCents: 100000,
  startAt: '2025-04-01T00:00:00.000Z',
  utmCampaign: 'spring_launch',
  utmSource: 'newsletter',
  utmMedium: 'email',
  ownerEmail: 'team@meridian.test',
}

describe('campaign-service: create / update / delete', () => {
  it('createCampaign assigns sequence, sets defaults, persists', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    expect(c.campaignNumber).toBe('CMP-000001')
    expect(c.status).toBe('planning')
    expect(c.spentCents).toBe(0)
    expect(c.kpis.impressions).toBe(0)
    expect(c.kpis.revenueCents).toBe(0)
    expect(s.campaigns.size).toBe(1)
  })

  it('createCampaign sets publishedAt when status=active', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, { ...baseInput, status: 'active' })
    expect(c.publishedAt).toBeDefined()
  })

  it('createCampaign rejects invalid fields', () => {
    const s = createCampaignStore()
    expect(() => createCampaign(s, { ...baseInput, name: '' })).toThrow(/required/i)
    expect(() => createCampaign(s, { ...baseInput, description: '' })).toThrow(/required/i)
    expect(() => createCampaign(s, { ...baseInput, type: 'xx' as 'product_launch' })).toThrow(/type/i)
    expect(() => createCampaign(s, { ...baseInput, channel: 'xx' as 'email' })).toThrow(/channel/i)
    expect(() => createCampaign(s, { ...baseInput, goal: 'xx' as 'conversion' })).toThrow(/goal/i)
    expect(() => createCampaign(s, { ...baseInput, budgetCents: -1 })).toThrow(/budget/i)
    expect(() => createCampaign(s, { ...baseInput, budgetCents: 2_000_000_000 })).toThrow(/budget/i)
    expect(() => createCampaign(s, { ...baseInput, endAt: '2020-01-01' })).toThrow(/after/i)
    expect(() => createCampaign(s, { ...baseInput, scheduledFor: '2020-01-01' })).toThrow(/future/i)
    expect(() => createCampaign(s, { ...baseInput, ownerEmail: 'bad' })).toThrow(/email/i)
    expect(() => createCampaign(s, { ...baseInput, utmCampaign: 'BAD' })).toThrow(/utm/i)
    expect(() => createCampaign(s, { ...baseInput, name: 'x'.repeat(300) })).toThrow(/too long/i)
  })

  it('updateCampaign merges fields', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    const u = updateCampaign(s, c.id, { name: 'New', tags: ['t1', 't2'], budgetCents: 200000 })
    expect(u.name).toBe('New')
    expect(u.tags.length).toBe(2)
    expect(u.budgetCents).toBe(200000)
  })

  it('updateCampaign 404 and validation', () => {
    const s = createCampaignStore()
    expect(() => updateCampaign(s, 'nope', { name: 'X' })).toThrow(/not found/i)
    const c = createCampaign(s, baseInput)
    expect(() => updateCampaign(s, c.id, { name: '' })).toThrow(/empty/i)
    expect(() => updateCampaign(s, c.id, { budgetCents: -1 })).toThrow(/range/i)
    expect(() => updateCampaign(s, c.id, { endAt: '2020-01-01' })).toThrow(/after/i)
  })

  it('deleteCampaign removes or 404s', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    deleteCampaign(s, c.id)
    expect(getCampaignById(s, c.id)).toBeUndefined()
    expect(() => deleteCampaign(s, 'nope')).toThrow(/not found/i)
  })
})

describe('campaign-service: state transitions', () => {
  it('planning → active / archived / cancelled', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    expect(activateCampaign(s, c.id).status).toBe('active')
    const c2 = createCampaign(s, { ...baseInput, name: 'B' })
    expect(archiveCampaign(s, c2.id).status).toBe('archived')
    const c3 = createCampaign(s, { ...baseInput, name: 'C' })
    expect(cancelCampaign(s, c3.id).status).toBe('cancelled')
  })

  it('active → paused / completed', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, { ...baseInput, status: 'active' })
    expect(pauseCampaign(s, c.id).status).toBe('paused')
    const c2 = createCampaign(s, { ...baseInput, name: 'B', status: 'active' })
    expect(completeCampaign(s, c2.id).status).toBe('completed')
  })

  it('paused → active', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, { ...baseInput, status: 'paused' })
    expect(activateCampaign(s, c.id).status).toBe('active')
  })

  it('rejects invalid transitions', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, { ...baseInput, status: 'completed' })
    expect(() => activateCampaign(s, c.id)).toThrow(/transition/i)
  })

  it('scheduleCampaign requires future date and sets status=scheduled', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    expect(() => scheduleCampaign(s, c.id, '2020-01-01')).toThrow(/future/i)
    const out = scheduleCampaign(s, c.id, '2099-01-01T00:00:00.000Z')
    expect(out.status).toBe('scheduled')
    expect(out.scheduledFor).toBe('2099-01-01T00:00:00.000Z')
  })
})

describe('campaign-service: tracking & queries', () => {
  it('track impressions / click / conversion / spend', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, baseInput)
    expect(trackCampaignImpressions(s, c.id, 100).kpis.impressions).toBe(100)
    expect(trackCampaignClick(s, c.id).kpis.clicks).toBe(1)
    expect(trackCampaignConversion(s, c.id, 5000).kpis.revenueCents).toBe(5000)
    expect(trackCampaignSpend(s, c.id, 1000).spentCents).toBe(1000)
  })

  it('track rejects invalid inputs and missing', () => {
    const s = createCampaignStore()
    expect(() => trackCampaignImpressions(s, 'nope')).toThrow(/not found/i)
    const c = createCampaign(s, baseInput)
    expect(() => trackCampaignImpressions(s, c.id, 0)).toThrow(/positive/i)
    expect(() => trackCampaignConversion(s, c.id, -1)).toThrow(/negative/i)
    expect(() => trackCampaignSpend(s, c.id, 0)).toThrow(/positive/i)
  })

  it('spend over budget throws', () => {
    const s = createCampaignStore()
    const c = createCampaign(s, { ...baseInput, budgetCents: 100 })
    expect(() => trackCampaignSpend(s, c.id, 200)).toThrow(/budget/i)
  })

  it('autoCompleteCampaigns moves past-end active to completed', () => {
    const s = createCampaignStore()
    createCampaign(s, { ...baseInput, name: 'A', status: 'active', startAt: '2023-01-01T00:00:00.000Z', endAt: '2024-01-01T00:00:00.000Z' })
    createCampaign(s, { ...baseInput, name: 'B', status: 'active' })
    const done = autoCompleteCampaigns(s, '2025-06-01T00:00:00.000Z')
    expect(done.length).toBe(1)
  })

  it('getCampaignStats aggregates', () => {
    const s = createCampaignStore()
    createCampaign(s, { ...baseInput, name: 'A', status: 'active' })
    createCampaign(s, { ...baseInput, name: 'B', status: 'paused' })
    const stats = getCampaignStats(s)
    expect(stats.total).toBe(2)
    expect(stats.active).toBe(1)
    expect(stats.paused).toBe(1)
    expect(stats.totalBudget).toBe(200000)
    expect(stats.totalSpent).toBe(0)
  })
})
