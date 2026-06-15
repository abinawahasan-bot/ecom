'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import { criterionLabel } from './recommendation-helpers'
import type { CustomerSegmentView } from './recommendation-types'
import type { SegmentCriterion } from '@/lib/recommendation'

interface SegmentDetailProps {
  segment: CustomerSegmentView
  criteria: SegmentCriterion[]
  onClose?: () => void
}

export function SegmentDetail({ segment, criteria, onClose }: SegmentDetailProps): JSX.Element {
  return (
    <aside className="flex flex-col gap-4 rounded-lg border border-stone-200 bg-white p-5 shadow-sm" data-testid="segment-detail" data-segment-id={segment.id}>
      <header className="flex items-start justify-between gap-2">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{segment.code}</span>
          <h2 className="text-lg font-semibold text-stone-900">{segment.name}</h2>
          <p className="text-sm text-stone-600">{segment.description}</p>
          <div className="flex items-center gap-1.5">
            <ToneBadge label={segment.activeLabel} tone={segment.activeTone} />
            <ToneBadge label={segment.priorityLabel} tone="info" />
          </div>
        </div>
        {onClose ? (
          <button type="button" onClick={onClose} className="text-xs text-stone-500 hover:text-stone-900" aria-label="Close detail">Close</button>
        ) : null}
      </header>
      <dl className="grid grid-cols-2 gap-3 text-sm">
        <div><dt className="text-stone-500">Member count</dt><dd className="font-medium text-stone-900">{segment.memberCount}</dd></div>
        <div><dt className="text-stone-500">Criteria</dt><dd className="font-medium text-stone-900">{segment.criteriaLabel}</dd></div>
        <div className="col-span-2"><dt className="text-stone-500">Created</dt><dd className="font-medium text-stone-900">{segment.createdAtLabel}</dd></div>
      </dl>
      {criteria.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Criteria</p>
          <ul className="flex flex-col gap-1" data-testid="segment-criteria">
            {criteria.map((c, i) => (
              <li key={i} className="rounded-md border border-stone-200 bg-stone-50 px-3 py-1.5 text-sm text-stone-700">
                {criterionLabel(c)}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </aside>
  )
}
