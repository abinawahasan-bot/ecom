'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { Tone } from './recommendation-types'

interface ConfidenceBadgeProps {
  confidence: number
  label: string
  tone: Tone
}

export function ConfidenceBadge({ label, tone }: ConfidenceBadgeProps): JSX.Element {
  return (
    <ToneBadge label={label} tone={tone} testId="confidence-badge" />
  )
}
