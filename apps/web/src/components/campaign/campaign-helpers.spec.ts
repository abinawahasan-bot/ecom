import { describe, expect, it } from 'vitest'
import { toCampaignView, buildCampaignAnalytics, filterCampaignsByStatus, filterCampaignsByChannel, filterCampaignsByGoal, campaignStatusOptions, campaignChannelOptions, campaignGoalOptions, campaignTypeOptions } from './campaign-types'
import { buildCampaignSeed, buildCampaigns } from './campaign-test-fixtures'

const AT = '2025-06-01T00:00:00.000Z'

describe('campaign-types and helpers', () => {
  it('options expose canonical values', () => {
    expect(campaignStatusOptions().length).toBe(7)
    expect(campaignChannelOptions().length).toBe(9)
    expect(campaignGoalOptions().length).toBe(6)
    expect(campaignTypeOptions().length).toBe(10)
  })

  it('toCampaignView maps tone, labels, computed metrics, in-window', () => {
    const seed = buildCampaignSeed()
    const v = toCampaignView(seed[0]!, AT)
    expect(v.tone).toBe('success')
    expect(v.statusLabel).toBe('Active')
    expect(v.channelLabel).toBe('Email')
    expect(v.goalLabel).toBe('Conversion')
    expect(v.typeLabel).toBe('Product Launch')
    expect(v.computed.ctrLabel).toMatch(/%/)
    expect(v.computed.roiLabel).toMatch(/%/)
    expect(v.isInWindow).toBe(true)
    expect(v.spentPct).toBeGreaterThan(0)
  })

  it('toCampaignView reports out-of-window when applicable', () => {
    const seed = buildCampaignSeed()
    const expired = { ...seed[0]!, endAt: '2024-01-01T00:00:00.000Z' }
    const v = toCampaignView(expired, AT)
    expect(v.isInWindow).toBe(false)
  })

  it('toCampaignView flags over-budget', () => {
    const seed = buildCampaignSeed()
    const overspent = { ...seed[0]!, spentCents: seed[0]!.budgetCents + 1000 }
    const v = toCampaignView(overspent, AT)
    expect(v.isOverBudget).toBe(true)
  })

  it('buildCampaignAnalytics aggregates counts, top performers, by channel/goal', () => {
    const seed = buildCampaignSeed()
    const views = seed.map((c) => toCampaignView(c, AT))
    const a = buildCampaignAnalytics(views, AT)
    expect(a.total).toBe(seed.length)
    expect(a.byChannel.length).toBe(9)
    expect(a.byGoal.length).toBe(6)
    expect(a.topByRevenue).not.toBeNull()
    expect(a.topByRoi).not.toBeNull()
    expect(a.topByConversions).not.toBeNull()
    expect(a.summary).toContain('campaigns')
  })

  it('filters: byStatus / byChannel / byGoal', () => {
    const views = buildCampaigns(9).map((c) => toCampaignView(c, AT))
    expect(filterCampaignsByStatus(views, 'all').length).toBe(9)
    expect(filterCampaignsByStatus(views, 'active').length).toBeGreaterThan(0)
    expect(filterCampaignsByChannel(views, 'all').length).toBe(9)
    expect(filterCampaignsByChannel(views, 'email').length).toBeGreaterThan(0)
    expect(filterCampaignsByGoal(views, 'all').length).toBe(9)
    expect(filterCampaignsByGoal(views, 'conversion').length).toBeGreaterThan(0)
  })
})
