'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { CustomerSegmentView } from './recommendation-types'

interface SegmentBadgeProps {
  segment: CustomerSegmentView
  showCount?: boolean
}

export function SegmentBadge({ segment, showCount = true }: SegmentBadgeProps): JSX.Element {
  return (
    <div className="inline-flex items-center gap-2" data-testid="segment-badge" data-segment-id={segment.id}>
      <ToneBadge label={segment.activeLabel} tone={segment.activeTone} />
      <span className="font-mono text-xs text-stone-600">{segment.code}</span>
      <span className="text-sm font-medium text-stone-900">{segment.name}</span>
      {showCount ? <span className="text-xs text-stone-500">· {segment.memberCount} members</span> : null}
    </div>
  )
}
