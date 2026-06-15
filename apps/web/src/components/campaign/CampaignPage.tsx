'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { CampaignAnalyticsPanel } from './CampaignAnalyticsPanel'
import { CampaignDetail } from './CampaignDetail'
import { CampaignList } from './CampaignList'
import { CampaignTabBar } from './CampaignTabBar'
import { useCampaignStore } from './campaign-store'
import {
  campaignChannelOptions,
  campaignGoalOptions,
  campaignStatusOptions,
  filterCampaignsByChannel,
  filterCampaignsByGoal,
  filterCampaignsByStatus,
} from './campaign-types'
import type { CampaignTabDescriptor } from './CampaignTabBar'

export function CampaignPage(): JSX.Element {
  const view = useCampaignStore((s) => s.view)
  const activeTab = useCampaignStore((s) => s.activeTab)
  const setActiveTab = useCampaignStore((s) => s.setActiveTab)
  const statusFilter = useCampaignStore((s) => s.statusFilter)
  const setStatusFilter = useCampaignStore((s) => s.setStatusFilter)
  const channelFilter = useCampaignStore((s) => s.channelFilter)
  const setChannelFilter = useCampaignStore((s) => s.setChannelFilter)
  const goalFilter = useCampaignStore((s) => s.goalFilter)
  const setGoalFilter = useCampaignStore((s) => s.setGoalFilter)
  const searchTerm = useCampaignStore((s) => s.searchTerm)
  const setSearchTerm = useCampaignStore((s) => s.setSearchTerm)
  const selectedCampaignId = useCampaignStore((s) => s.selectedCampaignId)
  const selectCampaign = useCampaignStore((s) => s.selectCampaign)
  const trackImpression = useCampaignStore((s) => s.trackImpression)
  const trackClick = useCampaignStore((s) => s.trackClick)
  const trackConversion = useCampaignStore((s) => s.trackConversion)
  const trackSpend = useCampaignStore((s) => s.trackSpend)

  const tabs = useMemo<CampaignTabDescriptor[]>(() => [
    { key: 'list', label: 'Campaigns', description: 'Multi-channel marketing', badge: view.campaigns.length },
    { key: 'detail', label: 'Detail', description: 'Selected campaign', badge: selectedCampaignId !== null ? 1 : 0 },
    { key: 'analytics', label: 'Analytics', description: 'Performance overview', badge: view.campaigns.length },
  ], [view.campaigns.length, selectedCampaignId])

  const filtered = useMemo(() => {
    const byStatus = filterCampaignsByStatus(view.campaigns, statusFilter)
    const byChannel = filterCampaignsByChannel(byStatus, channelFilter)
    const byGoal = filterCampaignsByGoal(byChannel, goalFilter)
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return byGoal
    return byGoal.filter((c) => c.name.toLowerCase().includes(term) || c.campaignNumber.toLowerCase().includes(term) || c.description.toLowerCase().includes(term))
  }, [view.campaigns, statusFilter, channelFilter, goalFilter, searchTerm])

  const selectedCampaign = view.campaigns.find((c) => c.id === selectedCampaignId) ?? null

  return (
    <div className="flex flex-col gap-4" data-testid="campaign-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">Marketing Campaigns</h1>
        <p className="text-sm text-stone-500">Multi-channel campaign orchestration, budget tracking, and performance analytics for MERIDIAN.</p>
      </header>
      <CampaignTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3">
              <label className="text-xs font-medium text-stone-600" htmlFor="campaign-search">Search</label>
              <input id="campaign-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search name, number, description…" className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="campaign-search-input" />
              <label className="text-xs font-medium text-stone-600">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'planning' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled' | 'archived')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="campaign-status-filter">
                <option value="all">All</option>
                {campaignStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="text-xs font-medium text-stone-600">Channel</label>
              <select value={channelFilter} onChange={(e) => setChannelFilter(e.target.value as 'all' | 'email' | 'push' | 'sms' | 'social' | 'in_app' | 'web' | 'retargeting' | 'affiliate' | 'influencer')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="campaign-channel-filter">
                <option value="all">All</option>
                {campaignChannelOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="text-xs font-medium text-stone-600">Goal</label>
              <select value={goalFilter} onChange={(e) => setGoalFilter(e.target.value as 'all' | 'awareness' | 'engagement' | 'conversion' | 'retention' | 'reactivation' | 'education')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="campaign-goal-filter">
                <option value="all">All</option>
                {campaignGoalOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <CampaignList campaigns={filtered} selectedId={selectedCampaignId} onSelect={selectCampaign} />
          </div>
          <div className="lg:col-span-2">
            <CampaignDetail campaign={selectedCampaign} onActivate={() => undefined} onPause={() => undefined} onComplete={() => undefined} onCancel={() => undefined} onArchive={() => undefined} onTrackImpression={trackImpression} onTrackClick={trackClick} onTrackConversion={trackConversion} onTrackSpend={() => trackSpend(selectedCampaign?.id ?? '', 1000)} />
          </div>
        </div>
      ) : null}
      {activeTab === 'detail' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <CampaignList campaigns={filtered} selectedId={selectedCampaignId} onSelect={(id) => { selectCampaign(id); setActiveTab('detail') }} />
          <CampaignDetail campaign={selectedCampaign} onActivate={() => undefined} onPause={() => undefined} onComplete={() => undefined} onCancel={() => undefined} onArchive={() => undefined} onTrackImpression={trackImpression} onTrackClick={trackClick} onTrackConversion={trackConversion} onTrackSpend={() => trackSpend(selectedCampaign?.id ?? '', 1000)} />
        </div>
      ) : null}
      {activeTab === 'analytics' ? <CampaignAnalyticsPanel analytics={view.analytics} /> : null}
    </div>
  )
}
