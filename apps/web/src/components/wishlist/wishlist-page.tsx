'use client'

import { useCallback, useMemo, useState, type ChangeEvent } from 'react'
import { useWishlist } from './use-wishlist'
import { WishlistHeader } from './wishlist-header'
import { WishlistToolbar } from './wishlist-toolbar'
import { WishlistList } from './wishlist-list'
import { WishlistEmpty } from './wishlist-empty'
import type { WishlistItem, WishlistSort } from './wishlist-types'

export interface WishlistPageProps {
  initialItems?: WishlistItem[]
  title?: string
  subtitle?: string
  shareUrl?: string
  shareTitle?: string
  shareDescription?: string
  enableSearch?: boolean
  enableSort?: boolean
  enableFilter?: boolean
  selectable?: boolean
  showAddToBag?: boolean
  showMoveToBag?: boolean
  showEditNote?: boolean
  showRemove?: boolean
  onAddToBag?: (item: WishlistItem, quantity: number) => void
  onMoveToBag?: (item: WishlistItem) => void
  onEditNote?: (item: WishlistItem) => void
  onRemove?: (item: WishlistItem) => void
  onBulkAddToBag?: (items: WishlistItem[]) => void
  onBulkRemove?: (ids: string[]) => void
  onClearAll?: () => void
  onAddAllToBag?: () => void
  emptyMessage?: string
  ctaHref?: string
  ctaLabel?: string
  className?: string
}

const SORT_OPTIONS: { value: WishlistSort; label: string }[] = [
  { value: 'recently_added', label: 'Recently added' },
  { value: 'name', label: 'Name' },
  { value: 'price_asc', label: 'Price: low to high' },
  { value: 'price_desc', label: 'Price: high to low' },
  { value: 'stock', label: 'Availability' },
]

const FILTER_OPTIONS: { value: 'all' | 'in_stock' | 'on_sale'; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'in_stock', label: 'In stock' },
  { value: 'on_sale', label: 'On sale' },
]

export function WishlistPage({
  initialItems,
  title,
  subtitle,
  shareUrl,
  shareTitle,
  shareDescription,
  enableSearch = true,
  enableSort = true,
  enableFilter = true,
  selectable = true,
  showAddToBag = true,
  showMoveToBag = false,
  showEditNote = false,
  showRemove = true,
  onAddToBag,
  onMoveToBag,
  onEditNote,
  onRemove,
  onBulkAddToBag,
  onBulkRemove,
  onClearAll,
  onAddAllToBag,
  emptyMessage,
  ctaHref,
  ctaLabel,
  className,
}: WishlistPageProps): React.ReactElement {
  const wishlist = useWishlist()
  const source = initialItems ?? wishlist.items
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const [sort, setSort] = useState<WishlistSort>('recently_added')
  const [filter, setFilter] = useState<'all' | 'in_stock' | 'on_sale'>('all')

  const visible = useMemo(() => {
    const filtered =
      filter === 'all'
        ? source
        : filter === 'in_stock'
          ? source.filter(i => i.inStock)
          : source.filter(
              i => i.compareAtPrice !== undefined && i.compareAtPrice.amount > i.price.amount,
            )
    const sorted = [...filtered]
    switch (sort) {
      case 'recently_added':
        sorted.sort((a, b) => (a.addedAt < b.addedAt ? 1 : a.addedAt > b.addedAt ? -1 : 0))
        break
      case 'name':
        sorted.sort((a, b) => a.name.localeCompare(b.name))
        break
      case 'price_asc':
        sorted.sort((a, b) => a.price.amount - b.price.amount)
        break
      case 'price_desc':
        sorted.sort((a, b) => b.price.amount - a.price.amount)
        break
      case 'stock':
        sorted.sort((a, b) => {
          if (a.inStock && !b.inStock) return -1
          if (!a.inStock && b.inStock) return 1
          return 0
        })
        break
    }
    return sorted
  }, [source, filter, sort])

  const handleSelectionChange = useCallback((ids: string[]) => {
    setSelectedIds(ids)
  }, [])

  const handleSelectAll = useCallback(
    (selected: boolean) => {
      if (selected) {
        setSelectedIds(visible.map(i => i.productId))
      } else {
        setSelectedIds([])
      }
    },
    [visible],
  )

  const handleClearSelection = useCallback(() => {
    setSelectedIds([])
  }, [])

  const handleRemoveSelected = useCallback(() => {
    wishlist.removeMany(selectedIds)
    onBulkRemove?.(selectedIds)
    setSelectedIds([])
  }, [selectedIds, wishlist, onBulkRemove])

  const handleAddSelectedToBag = useCallback(() => {
    if (!onBulkAddToBag) return
    const set_ = new Set(selectedIds)
    const items = visible.filter(i => set_.has(i.productId) && i.inStock)
    onBulkAddToBag(items)
  }, [selectedIds, visible, onBulkAddToBag])

  const handleMoveSelectedToBag = useCallback(() => {
    if (!onBulkAddToBag) return
    const set_ = new Set(selectedIds)
    const items = visible.filter(i => set_.has(i.productId) && i.inStock)
    onBulkAddToBag(items)
    wishlist.removeMany(selectedIds)
    setSelectedIds([])
  }, [selectedIds, visible, wishlist, onBulkAddToBag])

  const handleClearAll = useCallback(() => {
    wishlist.clear()
    onClearAll?.()
    setSelectedIds([])
  }, [wishlist, onClearAll])

  if (source.length === 0) {
    return (
      <div className={className}>
        <WishlistEmpty
          {...(title ? { title } : {})}
          {...(emptyMessage ? { message: emptyMessage } : {})}
          {...(ctaHref ? { ctaHref } : {})}
          {...(ctaLabel ? { ctaLabel } : {})}
        />
      </div>
    )
  }

  return (
    <div className={className}>
      <WishlistHeader
        count={source.length}
        {...(title ? { title } : {})}
        {...(subtitle ? { subtitle } : {})}
        showShare={Boolean(shareUrl)}
        {...(shareUrl ? { shareUrl } : {})}
        {...(shareTitle ? { shareTitle } : {})}
        {...(shareDescription ? { shareDescription } : {})}
        showClearAll={Boolean(onClearAll || wishlist.clear)}
        onClearAll={handleClearAll}
      />
      <div className="mt-6 flex flex-col gap-4">
        <WishlistToolbar
          totalCount={visible.length}
          selectedCount={selectedIds.length}
          {...(selectable ? { onSelectAll: handleSelectAll } : {})}
          {...(selectable ? { onClearSelection: handleClearSelection } : {})}
          {...(onBulkAddToBag ? { onAddSelectedToBag: handleAddSelectedToBag } : {})}
          {...(onBulkAddToBag ? { onMoveSelectedToBag: handleMoveSelectedToBag } : {})}
          onRemoveSelected={handleRemoveSelected}
          filter={
            enableFilter ? (
              <label className="flex items-center gap-2 text-xs">
                <span className="sr-only">Filter wishlist</span>
                <select
                  value={filter}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setFilter(e.target.value as typeof filter)}
                  aria-label="Filter wishlist"
                  className="appearance-none rounded-sm border border-stone-300 bg-paper-50 py-1.5 pl-3 pr-8 text-xs text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                >
                  {FILTER_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null
          }
          sort={
            enableSort ? (
              <label className="flex items-center gap-2 text-xs">
                <span className="sr-only">Sort wishlist</span>
                <select
                  value={sort}
                  onChange={(e: ChangeEvent<HTMLSelectElement>) => setSort(e.target.value as WishlistSort)}
                  aria-label="Sort wishlist"
                  className="appearance-none rounded-sm border border-stone-300 bg-paper-50 py-1.5 pl-3 pr-8 text-xs text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                >
                  {SORT_OPTIONS.map(o => (
                    <option key={o.value} value={o.value}>
                      Sort: {o.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null
          }
        />
        <WishlistList
          items={visible}
          selectable={selectable}
          selectedIds={selectedIds}
          onSelectionChange={handleSelectionChange}
          {...(onAddToBag ? { onAddToBag } : {})}
          {...(onMoveToBag ? { onMoveToBag } : {})}
          {...(onEditNote ? { onEditNote } : {})}
          {...(onRemove ? { onRemove } : {})}
          showAddToBag={showAddToBag}
          showMoveToBag={showMoveToBag}
          showEditNote={showEditNote}
          showRemove={showRemove}
          enableSearch={enableSearch}
        />
        {onAddAllToBag ? (
          <div className="flex justify-end border-t border-stone-200 pt-4">
            <button
              type="button"
              onClick={onAddAllToBag}
              className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm border border-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
            >
              Add all to bag
            </button>
          </div>
        ) : null}
      </div>
    </div>
  )
}
