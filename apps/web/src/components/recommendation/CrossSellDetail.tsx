'use client'

import type { JSX } from 'react'
import { CrossSellRuleBadge } from './CrossSellRuleBadge'
import { ToneBadge } from './ToneBadge'
import type { CrossSellSuggestionView } from './recommendation-types'

interface CrossSellDetailProps {
  suggestion: CrossSellSuggestionView
  onClose?: () => void
}

export function CrossSellDetail({ suggestion, onClose }: CrossSellDetailProps): JSX.Element {
  return (
    <aside className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm" data-testid="cross-sell-detail" data-suggestion-id={suggestion.id}>
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{suggestion.suggestionNumber}</span>
          <h2 className="text-lg font-semibold text-stone-900">{suggestion.sourceSku} → {suggestion.targetSku}</h2>
          <div className="flex items-center gap-1.5">
            <CrossSellRuleBadge suggestion={suggestion} />
            <ToneBadge label={suggestion.activeLabel} tone={suggestion.activeTone} />
            <ToneBadge label={`Priority ${suggestion.priority}`} tone="neutral" />
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} className="text-xs text-stone-500 hover:text-stone-900" aria-label="Close detail">Close</button>
        ) : null}
      </header>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-stone-500">Confidence</dt><dd className="font-medium text-stone-900">{suggestion.confidenceLabel}</dd></div>
        <div><dt className="text-stone-500">Conversion rate</dt><dd className="font-medium text-stone-900">{suggestion.conversionRateLabel}</dd></div>
        <div><dt className="text-stone-500">Co-occurrences</dt><dd className="font-medium text-stone-900">{suggestion.coOccurrenceCount}</dd></div>
        <div><dt className="text-stone-500">Total orders</dt><dd className="font-medium text-stone-900">{suggestion.totalOrders}</dd></div>
        <div><dt className="text-stone-500">Starts at</dt><dd className="font-medium text-stone-900">{suggestion.startsAtLabel}</dd></div>
        <div><dt className="text-stone-500">Ends at</dt><dd className="font-medium text-stone-900">{suggestion.endsAtLabel}</dd></div>
      </dl>
      {suggestion.hasNotes ? (
        <div className="rounded-md border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Notes</p>
          <p className="mt-1">{suggestion.notes}</p>
        </div>
      ) : null}
    </aside>
  )
}
