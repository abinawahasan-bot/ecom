'use client'

import type { JSX } from 'react'
import { UpsellRuleBadge } from './UpsellRuleBadge'
import { ToneBadge } from './ToneBadge'
import type { UpsellSuggestionView } from './recommendation-types'

interface UpsellCardProps {
  suggestion: UpsellSuggestionView
  onSelect?: (id: string) => void
}

export function UpsellCard({ suggestion, onSelect }: UpsellCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(suggestion.id)}
      data-testid="upsell-card"
      data-suggestion-id={suggestion.id}
      className="flex w-full flex-col items-start gap-2 rounded-md border border-stone-200 bg-white p-4 text-left transition-colors hover:border-stone-400"
    >
      <div className="flex w-full items-center justify-between">
        <div className="flex items-center gap-1.5">
          <UpsellRuleBadge suggestion={suggestion} />
          <ToneBadge label={suggestion.minTierLabel} tone={suggestion.minTierTone} />
        </div>
        <span className="text-xs font-semibold text-emerald-700">+{suggestion.priceDeltaLabel}</span>
      </div>
      <p className="text-sm font-medium text-stone-900">{suggestion.sourceSku} → {suggestion.targetSku}</p>
      <p className="text-xs text-stone-600">{suggestion.valueProposition}</p>
      <div className="flex w-full items-center justify-between text-xs text-stone-500">
        <span>Additional value {suggestion.additionalValueLabel}</span>
        <span>CVR {suggestion.conversionRateLabel}</span>
      </div>
      {suggestion.hasNotes ? <p className="text-xs text-stone-500 italic">{suggestion.notes}</p> : null}
    </button>
  )
}
