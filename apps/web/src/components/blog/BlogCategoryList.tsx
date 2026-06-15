'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BlogCategoryView } from './blog-types'

interface BlogCategoryListProps {
  categories: BlogCategoryView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function BlogCategoryList({ categories, selectedId, onSelect }: BlogCategoryListProps): JSX.Element {
  if (categories.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-blog-categories">No blog categories</div>
  }
  return (
    <ul className="divide-y divide-stone-200 rounded-md border border-stone-200 bg-white" data-testid="blog-category-list">
      {categories.map((c) => {
        const active = c.id === selectedId
        return (
          <li key={c.id}>
            <button
              type="button"
              onClick={() => onSelect(c.id)}
              data-selected={active}
              data-category-id={c.id}
              className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors ${active ? 'bg-stone-50' : 'hover:bg-stone-50/60'}`}
            >
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-medium text-stone-900">{c.name}</span>
                  <span className="font-mono text-[10px] text-stone-500">/{c.slug}</span>
                </div>
                <span className="text-xs text-stone-500">{c.description}</span>
              </div>
              <div className="flex flex-col items-end gap-1">
                <ToneBadge label={c.statusLabel} tone={c.tone} />
                <span className="text-xs text-stone-500">{c.postCount} posts · order {c.displayOrder}</span>
              </div>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
