'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { RecommendationStrategy } from '@/lib/recommendation'
import type { Tone } from './recommendation-types'

interface StrategyBadgeProps {
  strategy: RecommendationStrategy
  label: string
  tone: Tone
}

export function StrategyBadge({ label, tone }: StrategyBadgeProps): JSX.Element {
  return (
    <ToneBadge label={label} tone={tone} testId="strategy-badge" />
  )
}
