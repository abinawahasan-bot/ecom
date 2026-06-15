'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { CrossSellSuggestionView } from './recommendation-types'

interface CrossSellRuleBadgeProps {
  suggestion: CrossSellSuggestionView
}

export function CrossSellRuleBadge({ suggestion }: CrossSellRuleBadgeProps): JSX.Element {
  return (
    <ToneBadge label={suggestion.ruleLabel} tone={suggestion.ruleTone} testId="cross-sell-rule-badge" />
  )
}
