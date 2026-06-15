'use client'

import type { JSX } from 'react'
import { RecommendationItemRow } from './RecommendationItemRow'
import { ToneBadge } from './ToneBadge'
import type { RecommendationSetView } from './recommendation-types'

interface RecommendationRailProps {
  set: RecommendationSetView
  onSelectItem?: (id: string) => void
}

export function RecommendationRail({ set, onSelectItem }: RecommendationRailProps): JSX.Element {
  return (
    <section
      className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3"
      data-testid="recommendation-rail"
      data-set-id={set.id}
      data-strategy={set.strategy}
    >
      <header className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <span className="font-mono text-xs text-stone-500">{set.setNumber}</span>
          <h3 className="text-sm font-semibold text-stone-900">{set.placementLabel}</h3>
        </div>
        <div className="flex items-center gap-1.5">
          <ToneBadge label={set.strategyLabel} tone={set.strategyTone} />
          <ToneBadge label={set.expiredLabel} tone={set.expiredTone} />
        </div>
      </header>
      {set.items.length === 0 ? (
        <div className="rounded-md border border-dashed border-stone-300 p-4 text-center text-xs text-stone-500" data-testid="empty-rail">
          No items in this set
        </div>
      ) : (
        <div className="flex flex-col gap-1.5">
          {set.items.map((it) => (
            <RecommendationItemRow key={it.id} item={it} {...(onSelectItem ? { onSelect: onSelectItem } : {})} />
          ))}
        </div>
      )}
    </section>
  )
}
