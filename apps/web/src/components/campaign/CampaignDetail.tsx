'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { CampaignView } from './campaign-types'
import { formatPercent } from '@/lib/campaign'

interface CampaignDetailProps {
  campaign: CampaignView | null
  onActivate: (id: string) => void
  onPause: (id: string) => void
  onComplete: (id: string) => void
  onCancel: (id: string) => void
  onArchive: (id: string) => void
  onTrackImpression: (id: string) => void
  onTrackClick: (id: string) => void
  onTrackConversion: (id: string) => void
  onTrackSpend: (id: string) => void
}

export function CampaignDetail({ campaign, onActivate, onPause, onComplete, onCancel, onArchive, onTrackImpression, onTrackClick, onTrackConversion, onTrackSpend }: CampaignDetailProps): JSX.Element {
  if (!campaign) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-campaign-detail">Select a campaign to view details</div>
  }
  return (
    <div className="flex flex-col gap-4" data-testid="campaign-detail" data-campaign-id={campaign.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{campaign.campaignNumber}</span>
          <h2 className="text-lg font-semibold text-stone-900">{campaign.name}</h2>
          <span className="text-xs text-stone-500">{campaign.typeLabel} · {campaign.channelLabel} · {campaign.goalLabel}</span>
        </div>
        <ToneBadge label={campaign.statusLabel} tone={campaign.tone} />
      </div>
      <div className="rounded-md border border-stone-200 bg-white p-3">
        <div className="flex items-center justify-between text-xs text-stone-600">
          <span className="font-semibold text-stone-800">Budget utilization</span>
          <span className="font-mono">{campaign.spentLabel} / {campaign.budgetLabel} ({formatPercent(campaign.spentPct)})</span>
        </div>
        <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-stone-100">
          <div
            className={`h-full ${campaign.isOverBudget ? 'bg-rose-500' : campaign.spentPct > 0.9 ? 'bg-amber-500' : 'bg-emerald-500'}`}
            style={{ width: `${Math.min(100, Math.round(campaign.spentPct * 100))}%` }}
            data-testid="budget-bar"
          />
        </div>
      </div>
      <p className="text-sm text-stone-700" data-testid="campaign-description">{campaign.description}</p>
      <div className="grid grid-cols-2 gap-3 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Owner:</span> {campaign.ownerEmail}</div>
        <div><span className="font-semibold text-stone-800">In window:</span> {campaign.isInWindow ? 'Yes' : 'No'}</div>
        <div><span className="font-semibold text-stone-800">Start:</span> {campaign.startAtLabel}</div>
        <div><span className="font-semibold text-stone-800">End:</span> {campaign.endAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Scheduled:</span> {campaign.scheduledForLabel}</div>
        <div><span className="font-semibold text-stone-800">UTM:</span> {campaign.utmCampaign}/{campaign.utmSource}/{campaign.utmMedium}</div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 md:grid-cols-4">
        <Metric label="Impressions" value={campaign.kpis.impressions.toLocaleString('en-US')} />
        <Metric label="Clicks" value={campaign.kpis.clicks.toLocaleString('en-US')} tone="info" />
        <Metric label="Conversions" value={campaign.kpis.conversions.toLocaleString('en-US')} tone="success" />
        <Metric label="Revenue" value={campaign.revenueLabel} tone="success" />
        <Metric label="CTR" value={campaign.computed.ctrLabel} tone="info" />
        <Metric label="Conv. Rate" value={campaign.computed.conversionRateLabel} tone="info" />
        <Metric label="CPA" value={campaign.computed.cpaLabel} />
        <Metric label="ROI" value={campaign.computed.roiLabel} tone={campaign.computed.roi >= 0 ? 'success' : 'danger'} />
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {campaign.status === 'planning' || campaign.status === 'paused' ? <button type="button" onClick={() => onActivate(campaign.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-activate-campaign">Activate</button> : null}
        {campaign.status === 'active' ? <button type="button" onClick={() => onPause(campaign.id)} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100" data-testid="btn-pause-campaign">Pause</button> : null}
        {campaign.status === 'active' || campaign.status === 'paused' ? <button type="button" onClick={() => onComplete(campaign.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-complete-campaign">Complete</button> : null}
        {campaign.status !== 'cancelled' && campaign.status !== 'archived' && campaign.status !== 'completed' ? <button type="button" onClick={() => onCancel(campaign.id)} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100" data-testid="btn-cancel-campaign">Cancel</button> : null}
        {campaign.status !== 'archived' ? <button type="button" onClick={() => onArchive(campaign.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-archive-campaign">Archive</button> : null}
        <button type="button" onClick={() => onTrackImpression(campaign.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-impression">+1 Impression</button>
        <button type="button" onClick={() => onTrackClick(campaign.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-click">+1 Click</button>
        <button type="button" onClick={() => onTrackConversion(campaign.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-conversion">+1 Conversion</button>
        <button type="button" onClick={() => onTrackSpend(campaign.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-spend">+ $10 Spend</button>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }): JSX.Element {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-2">
      <span className="text-[10px] uppercase tracking-wide text-stone-500">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-base font-semibold text-stone-900">{value}</span>
        {tone !== undefined ? <ToneBadge label="" tone={tone} /> : null}
      </div>
    </div>
  )
}
