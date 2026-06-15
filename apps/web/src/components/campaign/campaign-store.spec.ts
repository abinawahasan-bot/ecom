import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { _resetForTests, useCampaignStore } from './campaign-store'
import { campaignSampleCampaigns } from './campaign-sample-data'

describe('useCampaignStore', () => {
  beforeEach(() => { _resetForTests(); useCampaignStore.getState().reset() })
  afterEach(() => { useCampaignStore.getState().reset() })

  it('starts empty', () => {
    const s = useCampaignStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.campaigns).toEqual([])
  })

  it('hydrate populates view', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    const s = useCampaignStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.campaigns.length).toBe(campaignSampleCampaigns.length)
  })

  it('tab, status, channel, goal, search, select', () => {
    const fn = useCampaignStore.getState()
    fn.setActiveTab('analytics')
    expect(useCampaignStore.getState().activeTab).toBe('analytics')
    fn.setStatusFilter('active')
    expect(useCampaignStore.getState().statusFilter).toBe('active')
    fn.setChannelFilter('email')
    expect(useCampaignStore.getState().channelFilter).toBe('email')
    fn.setGoalFilter('conversion')
    expect(useCampaignStore.getState().goalFilter).toBe('conversion')
    fn.setSearchTerm('q')
    expect(useCampaignStore.getState().searchTerm).toBe('q')
    fn.selectCampaign('x')
    expect(useCampaignStore.getState().selectedCampaignId).toBe('x')
  })

  it('trackImpression/Click/Conversion/Spend increment and update view', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    const c = useCampaignStore.getState().view.campaigns[0]
    expect(c).toBeDefined()
    if (!c) return
    useCampaignStore.getState().trackImpression(c.id, 10)
    useCampaignStore.getState().trackClick(c.id)
    useCampaignStore.getState().trackConversion(c.id, 5000)
    useCampaignStore.getState().trackSpend(c.id, 1000)
    const updated = useCampaignStore.getState().view.campaigns.find((x) => x.id === c.id)
    expect(updated?.kpis.impressions).toBe(c.kpis.impressions + 10)
    expect(updated?.kpis.clicks).toBe(c.kpis.clicks + 1)
    expect(updated?.kpis.revenueCents).toBe(c.kpis.revenueCents + 5000)
    expect(updated?.spentCents).toBe(c.spentCents + 1000)
  })

  it('track on missing is a no-op', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    useCampaignStore.getState().trackImpression('nope')
    useCampaignStore.getState().trackClick('nope')
    useCampaignStore.getState().trackConversion('nope')
    useCampaignStore.getState().trackSpend('nope', 1000)
    expect(useCampaignStore.getState().view.campaigns.length).toBe(campaignSampleCampaigns.length)
  })

  it('reset clears back to empty', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    useCampaignStore.getState().reset()
    const s = useCampaignStore.getState()
    expect(s.view.campaigns).toEqual([])
    expect(s.view.analytics.total).toBe(0)
    expect(s.activeTab).toBe('list')
    expect(s.statusFilter).toBe('all')
  })
})
