'use client'

import type { JSX } from 'react'
import { FaqCard } from './FaqCard'
import type { FaqItemView } from './faq-types'

interface FaqListProps {
  items: FaqItemView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function FaqList({ items, selectedId, onSelect }: FaqListProps): JSX.Element {
  if (items.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-faqs">No FAQ items</div>
  }
  return (
    <div className="flex flex-col gap-2" data-testid="faq-list">
      {items.map((i) => (
        <FaqCard key={i.id} item={i} selected={selectedId === i.id} onClick={onSelect} />
      ))}
    </div>
  )
}
