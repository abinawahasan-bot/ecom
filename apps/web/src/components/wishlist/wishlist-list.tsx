'use client'

import { useMemo, useState, type ChangeEvent } from 'react'
import { Heart, Search } from 'lucide-react'
import { cn } from '@/lib/utils'
import { WishlistItemCard } from './wishlist-item-card'
import type { WishlistItem } from './wishlist-types'

export interface WishlistListProps {
  items: WishlistItem[]
  selectable?: boolean
  defaultSelectedIds?: string[]
  selectedIds?: string[]
  onSelectionChange?: (selectedIds: string[]) => void
  onAddToBag?: (item: WishlistItem, quantity: number) => void
  onMoveToBag?: (item: WishlistItem) => void
  onEditNote?: (item: WishlistItem) => void
  onRemove?: (item: WishlistItem) => void
  addingToBagIds?: string[]
  showAddToBag?: boolean
  showMoveToBag?: boolean
  showEditNote?: boolean
  showRemove?: boolean
  layout?: 'grid' | 'list'
  enableSearch?: boolean
  searchPlaceholder?: string
  emptyMessage?: string
  className?: string
  itemClassName?: string
  bulkAddToBagTrigger?: (selectedItems: WishlistItem[]) => void
}

export function WishlistList({
  items,
  selectable = false,
  defaultSelectedIds,
  selectedIds: controlledSelectedIds,
  onSelectionChange,
  onAddToBag,
  onMoveToBag,
  onEditNote,
  onRemove,
  addingToBagIds = [],
  showAddToBag = true,
  showMoveToBag = false,
  showEditNote = false,
  showRemove = true,
  layout = 'list',
  enableSearch = false,
  searchPlaceholder = 'Search wishlist…',
  emptyMessage = 'Your wishlist is empty.',
  className,
  itemClassName,
}: WishlistListProps): React.ReactElement {
  const [internal, setInternal] = useState<string[]>(defaultSelectedIds ?? [])
  const selectedIds = controlledSelectedIds ?? internal
  const [query, setQuery] = useState('')

  const filtered = useMemo(() => {
    if (!query.trim()) return items
    const q = query.toLowerCase()
    return items.filter(
      i =>
        i.name.toLowerCase().includes(q) ||
        i.brand.toLowerCase().includes(q) ||
        i.categories.some(c => c.toLowerCase().includes(q)),
    )
  }, [items, query])

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds])

  const setSelection = (next: string[]) => {
    if (controlledSelectedIds === undefined) {
      setInternal(next)
    }
    onSelectionChange?.(next)
  }

  const handleItemSelect = (productId: string, selected: boolean) => {
    const next = selected
      ? Array.from(new Set([...selectedIds, productId]))
      : selectedIds.filter(id => id !== productId)
    setSelection(next)
  }

  const isAllSelected =
    items.length > 0 && items.every(i => selectedSet.has(i.productId))

  const handleSearchInput = (e: ChangeEvent<HTMLInputElement>) => {
    setQuery(e.target.value)
  }

  if (items.length === 0) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center gap-3 rounded-sm border border-dashed border-stone-300 bg-paper-100 px-6 py-12 text-center',
          className,
        )}
      >
        <Heart className="h-8 w-8 text-ink-300" aria-hidden="true" />
        <p className="text-sm text-ink-500">{emptyMessage}</p>
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-3', className)}>
      {enableSearch ? (
        <div className="relative">
          <label htmlFor="wishlist-search" className="sr-only">
            Search wishlist
          </label>
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-400"
            aria-hidden="true"
          />
          <input
            id="wishlist-search"
            type="search"
            value={query}
            onChange={handleSearchInput}
            placeholder={searchPlaceholder}
            className="h-10 w-full rounded-sm border border-stone-300 bg-paper-50 pl-9 pr-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
          />
        </div>
      ) : null}
      <p className="sr-only" aria-live="polite">
        {isAllSelected
          ? `All ${items.length} items selected`
          : `${selectedIds.length} of ${items.length} selected`}
      </p>
      <ul
        role="list"
        className={cn(
          'flex flex-col gap-3',
          layout === 'grid' ? 'sm:grid sm:grid-cols-2 sm:gap-4 sm:[&>li]:mb-0' : '',
        )}
      >
        {filtered.map(item => (
          <li key={item.id}>
            <WishlistItemCard
              item={item}
              {...(selectable ? { selectable: true } : {})}
              selected={selectedSet.has(item.productId)}
              onSelectionChange={sel => handleItemSelect(item.productId, sel)}
              {...(onAddToBag ? { onAddToBag } : {})}
              {...(onMoveToBag ? { onMoveToBag } : {})}
              {...(onEditNote ? { onEditNote } : {})}
              {...(onRemove ? { onRemove } : {})}
              addingToBag={addingToBagIds.includes(item.productId)}
              showAddToBag={showAddToBag}
              showMoveToBag={showMoveToBag}
              showEditNote={showEditNote}
              showRemove={showRemove}
              layout={layout}
              {...(itemClassName ? { className: itemClassName } : {})}
            />
          </li>
        ))}
      </ul>
      {filtered.length === 0 ? (
        <p className="rounded-sm border border-dashed border-stone-300 bg-paper-100 px-4 py-6 text-center text-sm text-ink-500">
          No items match “{query}”.
        </p>
      ) : null}
    </div>
  )
}
