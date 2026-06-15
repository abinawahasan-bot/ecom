import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useCampaignStore } from './campaign-store'
import { campaignSampleCampaigns } from './campaign-sample-data'
import { CampaignList } from './CampaignList'
import { CampaignDetail } from './CampaignDetail'
import { CampaignAnalyticsPanel } from './CampaignAnalyticsPanel'
import { CampaignTabBar } from './CampaignTabBar'
import { CampaignPage } from './CampaignPage'
import { ToneBadge } from './ToneBadge'
import { toCampaignView, buildCampaignAnalytics } from './campaign-types'

const AT = '2025-06-01T00:00:00.000Z'

beforeEach(() => { _resetForTests(); useCampaignStore.getState().reset() })
afterEach(() => { useCampaignStore.getState().reset() })

describe('campaign components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('CampaignList empty + populated', () => {
    const { rerender } = render(<CampaignList campaigns={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-campaigns')).toBeTruthy()
    const views = campaignSampleCampaigns.map((c) => toCampaignView(c, AT))
    rerender(<CampaignList campaigns={views} selectedId={views[0]?.id ?? null} onSelect={() => undefined} />)
    expect(screen.getByTestId('campaign-list')).toBeTruthy()
  })

  it('CampaignDetail empty + populated', () => {
    const { rerender } = render(<CampaignDetail campaign={null} onActivate={() => undefined} onPause={() => undefined} onComplete={() => undefined} onCancel={() => undefined} onArchive={() => undefined} onTrackImpression={() => undefined} onTrackClick={() => undefined} onTrackConversion={() => undefined} onTrackSpend={() => undefined} />)
    expect(screen.getByTestId('empty-campaign-detail')).toBeTruthy()
    const v = toCampaignView(campaignSampleCampaigns[0]!, AT)
    rerender(<CampaignDetail campaign={v} onActivate={() => undefined} onPause={() => undefined} onComplete={() => undefined} onCancel={() => undefined} onArchive={() => undefined} onTrackImpression={() => undefined} onTrackClick={() => undefined} onTrackConversion={() => undefined} onTrackSpend={() => undefined} />)
    expect(screen.getByTestId('campaign-description')).toBeTruthy()
    expect(screen.getByTestId('budget-bar')).toBeTruthy()
  })

  it('CampaignAnalyticsPanel renders summary, top, by-channel, by-goal', () => {
    const views = campaignSampleCampaigns.map((c) => toCampaignView(c, AT))
    const a = buildCampaignAnalytics(views, AT)
    render(<CampaignAnalyticsPanel analytics={a} />)
    expect(screen.getByTestId('campaign-analytics-summary')).toBeTruthy()
    expect(screen.getByTestId('campaign-top-by-revenue')).toBeTruthy()
    expect(screen.getByTestId('campaign-top-by-roi')).toBeTruthy()
    expect(screen.getByTestId('campaign-top-by-conversions')).toBeTruthy()
    expect(screen.getByTestId('campaign-by-channel')).toBeTruthy()
    expect(screen.getByTestId('campaign-by-goal')).toBeTruthy()
  })

  it('CampaignTabBar marks active tab', () => {
    const tabs = [
      { key: 'list' as const, label: 'Campaigns', description: 'l', badge: 6 },
      { key: 'detail' as const, label: 'Detail', description: 'd', badge: 0 },
      { key: 'analytics' as const, label: 'Analytics', description: 'a', badge: 6 },
    ]
    render(<CampaignTabBar active="detail" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-detail').getAttribute('data-active')).toBe('true')
  })

  it('CampaignPage renders and switches tabs', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    render(<CampaignPage />)
    expect(screen.getByTestId('campaign-page')).toBeTruthy()
    expect(screen.getByTestId('campaign-list')).toBeTruthy()
    act(() => { useCampaignStore.getState().setActiveTab('analytics') })
    expect(screen.getByTestId('campaign-analytics-panel')).toBeTruthy()
  })

  it('CampaignPage selectCampaign shows detail in list view', () => {
    useCampaignStore.getState().hydrate(campaignSampleCampaigns)
    render(<CampaignPage />)
    const first = useCampaignStore.getState().view.campaigns[0]
    expect(first).toBeDefined()
    if (!first) return
    act(() => { useCampaignStore.getState().selectCampaign(first.id) })
    expect(screen.getByTestId('campaign-detail')).toBeTruthy()
  })
})
