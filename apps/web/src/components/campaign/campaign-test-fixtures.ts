import type { Campaign, CampaignChannel, CampaignGoal, CampaignStatus, CampaignType } from '@/lib/campaign'

export function buildCampaign(overrides: Partial<Campaign> = {}): Campaign {
  return {
    id: 'cmp_test_1',
    campaignNumber: 'CMP-000001',
    name: 'Test Campaign',
    description: 'A test campaign',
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

export function buildCampaignSeed(): Campaign[] {
  return [
    buildCampaign({ id: 'c1', campaignNumber: 'CMP-000001', name: 'Spring Launch', status: 'active', channel: 'email', goal: 'conversion', budgetCents: 500000, spentCents: 120000, kpis: { impressions: 50000, reach: 35000, clicks: 2500, conversions: 250, revenueCents: 875000, unsubscribes: 5, shares: 80 }, startAt: '2025-03-01T00:00:00.000Z', endAt: '2025-06-01T00:00:00.000Z', publishedAt: '2025-03-01T00:00:00.000Z' }),
    buildCampaign({ id: 'c2', campaignNumber: 'CMP-000002', name: 'Loyalty Reactivation', status: 'active', channel: 'email', goal: 'reactivation', budgetCents: 200000, spentCents: 50000, kpis: { impressions: 20000, reach: 15000, clicks: 800, conversions: 60, revenueCents: 180000, unsubscribes: 2, shares: 12 }, startAt: '2025-04-15T00:00:00.000Z', endAt: '2025-07-15T00:00:00.000Z', publishedAt: '2025-04-15T00:00:00.000Z' }),
    buildCampaign({ id: 'c3', campaignNumber: 'CMP-000003', name: 'Flash Sale Teaser', status: 'scheduled', channel: 'social', goal: 'conversion', budgetCents: 150000, spentCents: 0, kpis: { impressions: 0, reach: 0, clicks: 0, conversions: 0, revenueCents: 0, unsubscribes: 0, shares: 0 }, startAt: '2025-07-01T00:00:00.000Z', endAt: '2025-07-03T00:00:00.000Z', scheduledFor: '2025-06-25T00:00:00.000Z' }),
    buildCampaign({ id: 'c4', campaignNumber: 'CMP-000004', name: 'Abandoned Cart SMS', status: 'paused', channel: 'sms', goal: 'conversion', budgetCents: 100000, spentCents: 30000, kpis: { impressions: 5000, reach: 4500, clicks: 200, conversions: 25, revenueCents: 95000, unsubscribes: 1, shares: 0 }, startAt: '2025-02-01T00:00:00.000Z' }),
    buildCampaign({ id: 'c5', campaignNumber: 'CMP-000005', name: 'Holiday Push 2024', status: 'completed', channel: 'push', goal: 'conversion', budgetCents: 300000, spentCents: 280000, kpis: { impressions: 100000, reach: 80000, clicks: 5000, conversions: 800, revenueCents: 2400000, unsubscribes: 12, shares: 200 }, startAt: '2024-11-01T00:00:00.000Z', endAt: '2024-12-31T00:00:00.000Z', publishedAt: '2024-11-01T00:00:00.000Z', completedAt: '2024-12-31T00:00:00.000Z' }),
    buildCampaign({ id: 'c6', campaignNumber: 'CMP-000006', name: 'Brand Awareness Survey', status: 'planning', channel: 'web', goal: 'awareness', budgetCents: 50000, spentCents: 0, kpis: { impressions: 0, reach: 0, clicks: 0, conversions: 0, revenueCents: 0, unsubscribes: 0, shares: 0 }, startAt: '2025-09-01T00:00:00.000Z', tags: ['q3', 'research'] }),
  ]
}

export function buildCampaigns(n: number): Campaign[] {
  const channels: CampaignChannel[] = ['email', 'push', 'sms', 'social', 'in_app', 'web', 'retargeting', 'affiliate', 'influencer']
  const goals: CampaignGoal[] = ['awareness', 'engagement', 'conversion', 'retention', 'reactivation', 'education']
  const types: CampaignType[] = ['product_launch', 'seasonal', 'flash_sale', 'loyalty', 'referral', 'win_back', 'brand_awareness', 'abandoned_cart', 'newsletter', 'survey']
  const statuses: CampaignStatus[] = ['planning', 'scheduled', 'active', 'paused', 'completed', 'cancelled', 'archived']
  return Array.from({ length: n }).map((_, i) => buildCampaign({
    id: `cmp_${i}`,
    campaignNumber: `CMP-${(i + 1).toString().padStart(6, '0')}`,
    name: `Campaign ${i}`,
    channel: channels[i % channels.length] ?? 'email',
    goal: goals[i % goals.length] ?? 'conversion',
    type: types[i % types.length] ?? 'product_launch',
    status: statuses[i % statuses.length] ?? 'planning',
  }))
}
