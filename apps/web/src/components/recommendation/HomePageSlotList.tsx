'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { HomePageSlotView } from './recommendation-types'

interface HomePageSlotListProps {
  slots: HomePageSlotView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function HomePageSlotList({ slots, selectedId, onSelect }: HomePageSlotListProps): JSX.Element {
  if (slots.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-slots">No homepage slots configured</div>
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white" data-testid="slot-list">
      {slots.map((s) => {
        const active = s.id === selectedId
        return (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              data-selected={active}
              data-slot-id={s.id}
              className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${active ? 'bg-stone-50' : 'hover:bg-stone-50/60'}`}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs text-stone-500">{s.slotNumber}</span>
                  <ToneBadge label={s.placementLabel} tone="info" />
                  <ToneBadge label={s.activeLabel} tone={s.activeTone} />
                  {!s.inWindow ? <ToneBadge label="Out of window" tone="warning" /> : null}
                </div>
                <span className="text-sm font-medium text-stone-900">{s.name}</span>
                <span className="text-xs text-stone-500">{s.description}</span>
              </div>
              <div className="flex flex-col items-end gap-1 text-right">
                <ToneBadge label={s.strategyLabel} tone={s.strategyTone} />
                <span className="text-xs text-stone-500">{s.maxItems} items · {s.segmentCount} segments · {s.priorityLabel}</span>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
