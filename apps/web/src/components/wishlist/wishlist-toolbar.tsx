'use client'

import { useState, type ChangeEvent } from 'react'
import { ShoppingBag, Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface WishlistToolbarProps {
  totalCount: number
  selectedCount: number
  onSelectAll?: (selected: boolean) => void
  onClearSelection?: () => void
  onRemoveSelected?: () => void
  onMoveSelectedToBag?: () => void
  onAddSelectedToBag?: () => void
  showAddSelectedToBag?: boolean
  showMoveSelectedToBag?: boolean
  showRemoveSelected?: boolean
  filter?: React.ReactNode
  sort?: React.ReactNode
  className?: string
}

export function WishlistToolbar({
  totalCount,
  selectedCount,
  onSelectAll,
  onClearSelection,
  onRemoveSelected,
  onMoveSelectedToBag,
  onAddSelectedToBag,
  showAddSelectedToBag = true,
  showMoveSelectedToBag = true,
  showRemoveSelected = true,
  filter,
  sort,
  className,
}: WishlistToolbarProps): React.ReactElement {
  const [selectAll, setSelectAll] = useState(false)
  const allSelected = selectedCount === totalCount && totalCount > 0

  const handleSelectAll = (e: ChangeEvent<HTMLInputElement>) => {
    const next = e.target.checked
    setSelectAll(next)
    onSelectAll?.(next)
  }

  const handleClearSelection = () => {
    setSelectAll(false)
    onClearSelection?.()
  }

  return (
    <div
      className={cn(
        'flex flex-col gap-3 border-b border-stone-200 py-3 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
      role="region"
      aria-label="Wishlist actions"
    >
      <div className="flex flex-wrap items-center gap-3">
        {onSelectAll ? (
          <label className="flex items-center gap-2 text-xs font-medium text-ink-700">
            <input
              type="checkbox"
              checked={allSelected || selectAll}
              onChange={handleSelectAll}
              aria-label="Select all items"
              className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-1 focus:ring-ink-900"
            />
            <span className="uppercase tracking-wider">
              {allSelected ? 'Deselect all' : 'Select all'}
            </span>
          </label>
        ) : null}
        {selectedCount > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-2xs font-medium uppercase tracking-wider text-ink-500" aria-live="polite">
              {selectedCount} selected
            </span>
            {showAddSelectedToBag && onAddSelectedToBag ? (
              <button
                type="button"
                onClick={onAddSelectedToBag}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-3 text-2xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                Add to bag
              </button>
            ) : null}
            {showMoveSelectedToBag && onMoveSelectedToBag ? (
              <button
                type="button"
                onClick={onMoveSelectedToBag}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border border-ink-900 px-3 text-2xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
              >
                <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                Move to bag
              </button>
            ) : null}
            {showRemoveSelected && onRemoveSelected ? (
              <button
                type="button"
                onClick={onRemoveSelected}
                className="inline-flex h-8 items-center justify-center gap-1.5 rounded-sm border border-stone-300 px-3 text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ember-600 hover:text-ember-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2"
              >
                <Trash2 className="h-3 w-3" aria-hidden="true" />
                Remove
              </button>
            ) : null}
            {onClearSelection ? (
              <button
                type="button"
                onClick={handleClearSelection}
                aria-label="Clear selection"
                className="inline-flex h-8 w-8 items-center justify-center rounded-sm text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {filter}
        {sort}
      </div>
    </div>
  )
}
