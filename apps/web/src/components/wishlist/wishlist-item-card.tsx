'use client'

import Link from 'next/link'
import { useState, type ChangeEvent } from 'react'
import { Minus, Plus, ShoppingBag, MoveRight } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RemoveFromWishlistButton } from './remove-from-wishlist-button'
import type { WishlistItem } from './wishlist-types'

export interface WishlistItemCardProps {
  item: WishlistItem
  selectable?: boolean
  selected?: boolean
  onSelectionChange?: (selected: boolean) => void
  onAddToBag?: (item: WishlistItem, quantity: number) => void
  onMoveToBag?: (item: WishlistItem) => void
  onEditNote?: (item: WishlistItem) => void
  onRemove?: (item: WishlistItem) => void
  addingToBag?: boolean
  showRemove?: boolean
  showAddToBag?: boolean
  showMoveToBag?: boolean
  showEditNote?: boolean
  layout?: 'grid' | 'list'
  className?: string
  quantity?: number
  defaultQuantity?: number
  onQuantityChange?: (q: number) => void
  minQuantity?: number
  maxQuantity?: number
  readOnlyQuantity?: boolean
}

function formatPrice(price: { amount: number; currency: string; formatted?: string }): string {
  if (price.formatted) return price.formatted
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: price.currency,
      maximumFractionDigits: price.amount % 1 === 0 ? 0 : 2,
    }).format(price.amount)
  } catch {
    return `${price.amount} ${price.currency}`
  }
}

function StockBadge({ item }: { item: WishlistItem }): React.ReactElement {
  if (item.inStock && !item.lowStock) {
    return (
      <p className="text-2xs font-medium uppercase tracking-wider text-sage-700" role="status">
        In stock
      </p>
    )
  }
  if (item.inStock && item.lowStock) {
    return (
      <p className="text-2xs font-medium uppercase tracking-wider text-ember-700" role="status">
        Low stock — only {item.availableCount ?? 'a few'} left
      </p>
    )
  }
  return (
    <p className="text-2xs font-medium uppercase tracking-wider text-ember-700" role="status">
      Out of stock
    </p>
  )
}

function VariantLine({ variants }: { variants: WishlistItem['variants'] }): React.ReactElement {
  if (variants.length === 0) return <></>
  return (
    <ul className="flex flex-wrap gap-1.5 text-xs text-ink-500" aria-label="Selected options">
      {variants.map(v => (
        <li key={v.id} className="inline-flex items-center gap-1">
          <span className="text-ink-700">{v.label}:</span>
          <span className="font-medium text-ink-900">{v.value}</span>
        </li>
      ))}
    </ul>
  )
}

function QuantityStepperInline({
  quantity,
  defaultQuantity = 1,
  onChange,
  min = 1,
  max = 10,
  readOnly = false,
}: {
  quantity?: number
  defaultQuantity?: number
  onChange?: (q: number) => void
  min?: number
  max?: number
  readOnly?: boolean
}): React.ReactElement {
  const [internal, setInternal] = useState<number>(defaultQuantity)
  const current = quantity ?? internal
  const handleChange = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next))
    setInternal(clamped)
    onChange?.(clamped)
  }
  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number.parseInt(e.target.value, 10)
    if (Number.isNaN(v)) return
    handleChange(v)
  }
  return (
    <div
      className="inline-flex items-center rounded-sm border border-stone-300 bg-paper-50"
      role="group"
      aria-label="Quantity"
    >
      <button
        type="button"
        onClick={() => handleChange(current - 1)}
        disabled={readOnly || current <= min}
        aria-label="Decrease quantity"
        className="flex h-9 w-9 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Minus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
      <input
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={current}
        onChange={handleInput}
        disabled={readOnly}
        aria-label="Quantity"
        className="h-9 w-12 border-x border-stone-300 bg-paper-50 text-center text-sm text-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed"
      />
      <button
        type="button"
        onClick={() => handleChange(current + 1)}
        disabled={readOnly || current >= max}
        aria-label="Increase quantity"
        className="flex h-9 w-9 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
      >
        <Plus className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  )
}

export function WishlistItemCard({
  item,
  selectable = false,
  selected = false,
  onSelectionChange,
  onAddToBag,
  onMoveToBag,
  onEditNote,
  onRemove,
  addingToBag = false,
  showRemove = true,
  showAddToBag = true,
  showMoveToBag = false,
  showEditNote = false,
  layout = 'list',
  className,
  quantity,
  defaultQuantity = 1,
  onQuantityChange,
  minQuantity = 1,
  maxQuantity = 10,
  readOnlyQuantity = false,
}: WishlistItemCardProps): React.ReactElement {
  const [internalQty, setInternalQty] = useState<number>(defaultQuantity)
  const currentQty = quantity ?? internalQty
  const handleQtyChange = (q: number) => {
    setInternalQty(q)
    onQuantityChange?.(q)
  }
  const onSale = item.compareAtPrice !== undefined && item.compareAtPrice.amount > item.price.amount

  const handleSelection = (e: ChangeEvent<HTMLInputElement>) => {
    onSelectionChange?.(e.target.checked)
  }

  const handleAddToBag = () => {
    if (!item.inStock) return
    onAddToBag?.(item, currentQty)
  }

  const handleMoveToBag = () => {
    onMoveToBag?.(item)
  }

  const isGrid = layout === 'grid'

  return (
    <article
      className={cn(
        'group flex gap-4 border border-stone-200 bg-paper-50 p-4 sm:gap-6 sm:p-5',
        isGrid ? 'flex-col' : 'flex-col sm:flex-row',
        className,
      )}
      aria-labelledby={`wl-${item.id}-name`}
    >
      <div className={cn('flex gap-3 sm:gap-4', isGrid ? '' : 'sm:flex-shrink-0')}>
        {selectable ? (
          <label
            className="flex flex-shrink-0 cursor-pointer items-start pt-1"
            aria-label={`Select ${item.name}`}
          >
            <input
              type="checkbox"
              checked={selected}
              onChange={handleSelection}
              className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-1 focus:ring-ink-900"
            />
          </label>
        ) : null}
        <Link
          href={item.href}
          className={cn(
            'flex-shrink-0 overflow-hidden rounded-sm bg-paper-200',
            isGrid ? 'aspect-[4/5] w-full' : 'h-28 w-28 sm:h-32 sm:w-32',
          )}
          aria-label={item.name}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={item.image.src}
            alt={item.image.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        </Link>
      </div>

      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h3
              id={`wl-${item.id}-name`}
              className="text-sm font-medium text-ink-900 sm:text-base"
            >
              <Link href={item.href} className="focus:outline-none focus-visible:underline">
                {item.name}
              </Link>
            </h3>
            <p className="text-2xs uppercase tracking-widest text-ink-500">{item.brand}</p>
            <VariantLine variants={item.variants} />
            {item.note ? (
              <p className="mt-1 text-xs italic text-ink-500" aria-label="Your note">
                “{item.note}”
              </p>
            ) : null}
            <StockBadge item={item} />
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <p
              className="text-sm font-medium text-ink-900 sm:text-base"
              aria-label={`Price ${formatPrice(item.price)}`}
            >
              {formatPrice(item.price)}
            </p>
            {onSale && item.compareAtPrice ? (
              <p
                className="text-2xs text-ink-500 line-through"
                aria-label={`Was ${formatPrice(item.compareAtPrice)}`}
              >
                {formatPrice(item.compareAtPrice)}
              </p>
            ) : null}
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            {showAddToBag && onAddToBag ? (
              <QuantityStepperInline
                {...(quantity !== undefined ? { quantity } : {})}
                defaultQuantity={defaultQuantity}
                onChange={handleQtyChange}
                min={minQuantity}
                max={maxQuantity}
                readOnly={readOnlyQuantity || addingToBag}
              />
            ) : null}
            {showAddToBag && onAddToBag ? (
              <button
                type="button"
                onClick={handleAddToBag}
                disabled={!item.inStock || addingToBag}
                aria-busy={addingToBag || undefined}
                className={cn(
                  'inline-flex h-9 items-center justify-center gap-1.5 rounded-sm px-4 text-xs font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed',
                  item.inStock
                    ? 'bg-ink-900 text-paper-100 hover:bg-ink-800'
                    : 'bg-paper-200 text-ink-400',
                )}
              >
                <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
                {addingToBag ? 'Adding…' : item.inStock ? 'Add to bag' : 'Notify me'}
              </button>
            ) : null}
            {showMoveToBag && onMoveToBag ? (
              <button
                type="button"
                onClick={handleMoveToBag}
                disabled={!item.inStock}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-ink-900 px-4 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <MoveRight className="h-3.5 w-3.5" aria-hidden="true" />
                Move to bag
              </button>
            ) : null}
          </div>
          <div className="flex items-center gap-1.5 text-xs">
            {showEditNote && onEditNote ? (
              <button
                type="button"
                onClick={() => onEditNote(item)}
                className="text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
              >
                Edit note
              </button>
            ) : null}
            {showRemove ? (
              <RemoveFromWishlistButton
                productId={item.productId}
                productName={item.name}
                variant="text"
                showIcon={false}
                removeLabel="Remove"
                {...(onRemove ? { onRemove: () => onRemove(item) } : {})}
              />
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}
