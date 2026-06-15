'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { RecommendationItemView } from './recommendation-types'

interface RecommendationItemRowProps {
  item: RecommendationItemView
  onSelect?: (id: string) => void
}

export function RecommendationItemRow({ item, onSelect }: RecommendationItemRowProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(item.id)}
      data-testid="recommendation-item-row"
      data-item-id={item.id}
      data-rank={item.rank}
      className="flex w-full items-center justify-between gap-3 rounded-md border border-stone-200 bg-white px-3 py-2 text-left transition-colors hover:border-stone-400"
    >
      <div className="flex flex-col gap-0.5">
        <span className="text-xs text-stone-500">#{item.rank}</span>
        <span className="font-mono text-sm font-semibold text-stone-900">{item.sku}</span>
        <span className="text-xs text-stone-500">{item.reason}</span>
      </div>
      <div className="flex flex-col items-end gap-1">
        <ToneBadge label={item.engagementLabel} tone={item.engagementTone} />
        <span className="text-xs text-stone-500">Score {item.scoreLabel} · Conf {item.confidenceLabel}</span>
      </div>
    </button>
  )
}
