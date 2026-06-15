'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { StaticPageView } from './pages-types'

interface PageCardProps {
  page: StaticPageView
  selected: boolean
  onClick: (id: string) => void
}

export function PageCard({ page, selected, onClick }: PageCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onClick(page.id)}
      data-selected={selected}
      data-page-id={page.id}
      className={`flex w-full flex-col gap-2 rounded-md border px-4 py-3 text-left transition-colors ${selected ? 'border-stone-900 bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-400'}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-xs text-stone-500">{page.pageNumber}</span>
        <ToneBadge label={page.statusLabel} tone={page.tone} />
        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{page.templateLabel}</span>
        {page.isMultilingual ? <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] text-sky-700">{page.availableLocales.length} locales</span> : null}
        {page.sectionCount > 0 ? <span className="rounded-md bg-violet-50 px-2 py-0.5 text-[10px] text-violet-700">{page.sectionCount} sections</span> : null}
      </div>
      <span className="text-sm font-semibold text-stone-900" data-testid="page-title">{page.title}</span>
      <span className="text-xs text-stone-500">{page.excerptPreview}</span>
      <div className="flex items-center justify-between text-[10px] text-stone-500">
        <span>{page.engagementLabel}</span>
        <span>Updated {page.updatedAtLabel}</span>
      </div>
    </button>
  )
}
