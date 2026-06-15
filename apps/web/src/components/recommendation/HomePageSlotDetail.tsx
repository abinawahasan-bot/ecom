'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { HomePageSlotView } from './recommendation-types'

interface HomePageSlotDetailProps {
  slot: HomePageSlotView
  onClose?: () => void
}

export function HomePageSlotDetail({ slot, onClose }: HomePageSlotDetailProps): JSX.Element {
  return (
    <aside className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm" data-testid="slot-detail" data-slot-id={slot.id}>
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{slot.slotNumber}</span>
          <h2 className="text-lg font-semibold text-stone-900">{slot.name}</h2>
          <p className="text-sm text-stone-600">{slot.description}</p>
          <div className="flex items-center gap-1.5">
            <ToneBadge label={slot.placementLabel} tone="info" />
            <ToneBadge label={slot.activeLabel} tone={slot.activeTone} />
            <ToneBadge label={slot.priorityLabel} tone="neutral" />
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} className="text-xs text-stone-500 hover:text-stone-900" aria-label="Close detail">Close</button>
        ) : null}
      </header>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-stone-500">Strategy</dt><dd className="font-medium text-stone-900">{slot.strategyLabel}</dd></div>
        <div><dt className="text-stone-500">Fallback</dt><dd className="font-medium text-stone-900">{slot.fallbackStrategyLabel}</dd></div>
        <div><dt className="text-stone-500">Max items</dt><dd className="font-medium text-stone-900">{slot.maxItems}</dd></div>
        <div><dt className="text-stone-500">Segments</dt><dd className="font-medium text-stone-900">{slot.segmentCount}</dd></div>
        <div><dt className="text-stone-500">Starts at</dt><dd className="font-medium text-stone-900">{slot.startsAtLabel}</dd></div>
        <div><dt className="text-stone-500">Ends at</dt><dd className="font-medium text-stone-900">{slot.endsAtLabel}</dd></div>
      </dl>
    </aside>
  )
}
