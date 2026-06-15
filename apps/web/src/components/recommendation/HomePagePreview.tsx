'use client'

import type { JSX } from 'react'
import { RecommendationItemRow } from './RecommendationItemRow'
import { ToneBadge } from './ToneBadge'
import type { HomePageLayoutView } from './recommendation-types'

interface HomePagePreviewProps {
  layout: HomePageLayoutView
  onSelectSlot?: (slotId: string) => void
}

export function HomePagePreview({ layout, onSelectSlot }: HomePagePreviewProps): JSX.Element {
  return (
    <section className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-stone-50 p-4" data-testid="home-page-preview">
      <header className="flex items-center justify-between gap-2">
        <div className="flex flex-col gap-0.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Live preview</p>
          <h2 className="text-lg font-semibold text-stone-900">Homepage layout</h2>
          <p className="text-xs text-stone-500">
            {layout.personalizedLabel} · {layout.slotCount} slots · {layout.totalItemCount} items · generated {layout.generatedAtLabel}
          </p>
        </div>
        <div className="flex items-center gap-1.5">
          <ToneBadge label={layout.personalizedLabel} tone={layout.personalized ? 'success' : 'neutral'} />
          {layout.segmentCount > 0 ? <ToneBadge label={`${layout.segmentCount} segments`} tone="info" /> : null}
        </div>
      </header>
      {layout.slots.length === 0 ? (
        <div className="rounded-md border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-500" data-testid="empty-layout">
          No homepage layout generated yet
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {layout.slots.map((slot) => (
            <article
              key={slot.slotId}
              className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3"
              data-testid="home-page-slot"
              data-slot-id={slot.slotId}
              onClick={() => onSelectSlot?.(slot.slotId)}
            >
              <header className="flex items-center justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <span className="font-mono text-xs text-stone-500">{slot.slotNumber}</span>
                  <h3 className="text-sm font-semibold text-stone-900">{slot.slotName}</h3>
                </div>
                <div className="flex items-center gap-1.5">
                  <ToneBadge label={slot.resolvedStrategyLabel} tone={slot.resolvedStrategyTone} />
                  <ToneBadge label={slot.reason} tone="neutral" />
                </div>
              </header>
              {slot.items.length === 0 ? (
                <div className="rounded-md border border-dashed border-stone-300 p-3 text-center text-xs text-stone-500">No items in this slot</div>
              ) : (
                <div className="flex flex-col gap-1.5">
                  {slot.items.map((it) => (
                    <RecommendationItemRow key={it.id} item={it} />
                  ))}
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </section>
  )
}
