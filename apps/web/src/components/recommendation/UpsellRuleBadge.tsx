'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { UpsellSuggestionView } from './recommendation-types'

interface UpsellRuleBadgeProps {
  suggestion: UpsellSuggestionView
}

export function UpsellRuleBadge({ suggestion }: UpsellRuleBadgeProps): JSX.Element {
  return (
    <ToneBadge label={suggestion.ruleLabel} tone={suggestion.ruleTone} testId="upsell-rule-badge" />
  )
}
