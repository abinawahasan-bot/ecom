'use client'

import type { JSX } from 'react'
import { PageCard } from './PageCard'
import type { StaticPageView } from './pages-types'

interface PageListProps {
  pages: StaticPageView[]
  selectedId: string | null
  onSelect: (id: string) => void
  emptyLabel?: string
}

export function PageList({ pages, selectedId, onSelect, emptyLabel = 'No pages' }: PageListProps): JSX.Element {
  if (pages.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-pages">{emptyLabel}</div>
  }
  return (
    <div className="flex flex-col gap-2" data-testid="page-list">
      {pages.map((p) => (
        <PageCard key={p.id} page={p} selected={selectedId === p.id} onClick={onSelect} />
      ))}
    </div>
  )
}
