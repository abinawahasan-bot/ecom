'use client'

import type { JSX } from 'react'
import { CampaignCard } from './CampaignCard'
import type { CampaignView } from './campaign-types'

interface CampaignListProps {
  campaigns: CampaignView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function CampaignList({ campaigns, selectedId, onSelect }: CampaignListProps): JSX.Element {
  if (campaigns.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-campaigns">No campaigns</div>
  }
  return (
    <div className="flex flex-col gap-2" data-testid="campaign-list">
      {campaigns.map((c) => (
        <CampaignCard key={c.id} campaign={c} selected={selectedId === c.id} onClick={onSelect} />
      ))}
    </div>
  )
}
