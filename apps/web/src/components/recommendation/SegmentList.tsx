'use client'

import type { JSX } from 'react'
import { SegmentBadge } from './SegmentBadge'
import type { CustomerSegmentView } from './recommendation-types'

interface SegmentListProps {
  segments: CustomerSegmentView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function SegmentList({ segments, selectedId, onSelect }: SegmentListProps): JSX.Element {
  if (segments.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-segments">No segments yet</div>
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white" data-testid="segment-list">
      {segments.map((seg) => {
        const active = seg.id === selectedId
        return (
          <li key={seg.id}>
            <button
              type="button"
              onClick={() => onSelect(seg.id)}
              data-selected={active}
              data-segment-id={seg.id}
              className={`flex w-full flex-col items-start gap-1.5 px-4 py-3 text-left transition-colors ${active ? 'bg-stone-50' : 'hover:bg-stone-50/60'}`}
            >
              <SegmentBadge segment={seg} />
              <p className="text-xs text-stone-500">{seg.description}</p>
              <p className="text-xs text-stone-500">{seg.criteriaLabel} · {seg.priorityLabel} · created {seg.createdAtLabel}</p>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
