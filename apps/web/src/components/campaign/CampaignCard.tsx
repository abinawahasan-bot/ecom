'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { CampaignView } from './campaign-types'
import { formatPercent } from '@/lib/campaign'

interface CampaignCardProps {
  campaign: CampaignView
  selected: boolean
  onClick: (id: string) => void
}

export function CampaignCard({ campaign, selected, onClick }: CampaignCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onClick(campaign.id)}
      data-selected={selected}
      data-campaign-id={campaign.id}
      className={`flex w-full items-center justify-between gap-4 rounded-md border px-4 py-3 text-left transition-colors ${selected ? 'border-stone-900 bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-400'}`}
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-stone-500">{campaign.campaignNumber}</span>
          <ToneBadge label={campaign.statusLabel} tone={campaign.tone} />
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{campaign.channelLabel}</span>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{campaign.goalLabel}</span>
        </div>
        <span className="text-sm font-semibold text-stone-900">{campaign.name}</span>
        <span className="text-xs text-stone-500">{campaign.typeLabel} · Owner {campaign.ownerEmail}</span>
      </div>
      <div className="flex flex-col items-end gap-0.5 text-right text-xs text-stone-500">
        <span className="font-mono text-stone-700">{campaign.spentLabel} / {campaign.budgetLabel}</span>
        <span>{formatPercent(campaign.spentPct)} spent</span>
        <span>CTR {campaign.computed.ctrLabel} · ROI {campaign.computed.roiLabel}</span>
        <span className="text-[10px]">{campaign.startAtLabel} → {campaign.endAtLabel}</span>
      </div>
    </button>
  )
}
