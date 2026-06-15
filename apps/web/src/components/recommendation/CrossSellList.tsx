'use client'

import type { JSX } from 'react'
import { CrossSellRuleBadge } from './CrossSellRuleBadge'
import { ToneBadge } from './ToneBadge'
import type { CrossSellSuggestionView } from './recommendation-types'

interface CrossSellListProps {
  suggestions: CrossSellSuggestionView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function CrossSellList({ suggestions, selectedId, onSelect }: CrossSellListProps): JSX.Element {
  if (suggestions.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-cross-sell">No cross-sell suggestions</div>
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white" data-testid="cross-sell-list">
      {suggestions.map((s) => {
        const active = s.id === selectedId
        return (
          <li key={s.id}>
            <button
              type="button"
              onClick={() => onSelect(s.id)}
              data-selected={active}
              data-suggestion-id={s.id}
              className={`flex w-full items-center justify-between gap-4 px-4 py-3 text-left transition-colors ${active ? 'bg-stone-50' : 'hover:bg-stone-50/60'}`}
            >
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5">
                  <span className="font-mono text-xs text-stone-500">{s.suggestionNumber}</span>
                  <CrossSellRuleBadge suggestion={s} />
                  <ToneBadge label={s.activeLabel} tone={s.activeTone} />
                  {!s.inWindow ? <ToneBadge label="Out of window" tone="warning" /> : null}
                </div>
                <span className="text-sm text-stone-700">{s.sourceSku} → {s.targetSku}</span>
                {s.hasNotes ? <span className="text-xs text-stone-500">{s.notes}</span> : null}
              </div>
              <div className="flex flex-col items-end gap-1 text-right">
                <span className="text-sm font-medium text-stone-900">Conf {s.confidenceLabel}</span>
                <span className="text-xs text-stone-500">{s.coOccurrenceCount} co-occurrences · {s.conversionRateLabel} CVR</span>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
