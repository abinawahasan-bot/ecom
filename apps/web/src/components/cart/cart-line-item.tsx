'use client'

import Link from 'next/link'
import { useState, type ChangeEvent } from 'react'
import { Heart } from 'lucide-react'
import { cn } from '@/lib/utils'
import { RemoveFromCartButton } from './remove-from-cart-button'
import { UpdateCartItem } from './update-cart-item'
import type { CartItem } from './cart-types'

export interface CartLineItemProps {
  item: CartItem
  selectable?: boolean
  selected?: boolean
  onSelectionChange?: (selected: boolean) => void
  onRemove?: (lineId: string) => void
  onMoveToWishlist?: (lineId: string) => void
  showRemove?: boolean
  showMoveToWishlist?: boolean
  showVariantPicker?: boolean
  showQuantityStepper?: boolean
  variantLabel?: string
  quantityLabel?: string
  layout?: 'list' | 'compact'
  className?: string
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

function StockBadge({ item }: { item: CartItem }): React.ReactElement {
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

export function CartLineItem({
  item,
  selectable = false,
  selected = false,
  onSelectionChange,
  onRemove,
  onMoveToWishlist,
  showRemove = true,
  showMoveToWishlist = true,
  showVariantPicker = true,
  showQuantityStepper = true,
  variantLabel = 'Size',
  quantityLabel = 'Quantity',
  layout = 'list',
  className,
}: CartLineItemProps): React.ReactElement {
  const [localQty, setLocalQty] = useState<number>(item.quantity)
  const onSale =
    item.compareAtPrice !== undefined && item.compareAtPrice.amount > item.price.amount
  const lineTotal = item.price.amount * (localQty || item.quantity)

  const handleSelection = (e: ChangeEvent<HTMLInputElement>) => {
    onSelectionChange?.(e.target.checked)
  }

  const handleQty = (next: number) => {
    setLocalQty(next)
  }

  const isCompact = layout === 'compact'

  return (
    <article
      className={cn(
        'group flex gap-4 border border-stone-200 bg-paper-50 p-4 sm:gap-5 sm:p-5',
        isCompact ? 'flex-col sm:flex-row' : 'flex-col sm:flex-row',
        className,
      )}
      aria-labelledby={`cart-${item.id}-name`}
    >
      <div className="flex gap-3 sm:flex-shrink-0">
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
            isCompact ? 'h-20 w-20' : 'h-28 w-28 sm:h-32 sm:w-32',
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
              id={`cart-${item.id}-name`}
              className="text-sm font-medium text-ink-900 sm:text-base"
            >
              <Link href={item.href} className="focus:outline-none focus-visible:underline">
                {item.name}
              </Link>
            </h3>
            <p className="text-2xs uppercase tracking-widest text-ink-500">{item.brand}</p>
            <ul
              className="flex flex-wrap gap-1.5 text-xs text-ink-500"
              aria-label="Selected options"
            >
              <li className="inline-flex items-center gap-1">
                <span className="text-ink-700">Color:</span>
                <span className="font-medium text-ink-900">Default</span>
              </li>
            </ul>
            <StockBadge item={item} />
          </div>
          <div className="flex flex-col items-end gap-1 text-right">
            <p
              className="text-sm font-medium text-ink-900 sm:text-base"
              aria-label={`Unit price ${formatPrice(item.price)}`}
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
            <p
              className="mt-1 text-xs text-ink-700"
              aria-label={`Line total ${formatPrice({ amount: lineTotal, currency: item.price.currency })}`}
            >
              {formatPrice({ amount: lineTotal, currency: item.price.currency })}
            </p>
          </div>
        </div>

        <div className="mt-auto flex flex-wrap items-end justify-between gap-3">
          <UpdateCartItem
            lineId={item.id}
            availableVariants={item.additionalVariants.length > 0 ? item.additionalVariants : [item.variant]}
            showVariantPicker={showVariantPicker && item.additionalVariants.length > 0}
            showQuantityStepper={showQuantityStepper}
            variantLabel={variantLabel}
            quantityLabel={quantityLabel}
            onQuantityChange={(_id, q) => handleQty(q)}
          />
          <div className="flex items-center gap-3 text-xs">
            {showMoveToWishlist && onMoveToWishlist ? (
              <button
                type="button"
                onClick={() => onMoveToWishlist(item.id)}
                className="inline-flex items-center gap-1 text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
                aria-label={`Move ${item.name} to wishlist`}
              >
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                Save
              </button>
            ) : null}
            {showRemove ? (
              <RemoveFromCartButton
                lineId={item.id}
                productName={item.name}
                variant="text"
                showIcon={false}
                removeLabel="Remove"
                {...(onRemove ? { onRemove } : {})}
              />
            ) : null}
          </div>
        </div>
      </div>
    </article>
  )
}
