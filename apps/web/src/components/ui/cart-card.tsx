'use client'

import Link from 'next/link'
import { useState, type ChangeEvent } from 'react'
import { Minus, Plus, Trash2, Gift, Heart } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CartCardProps {
  id: string
  href: string
  title: string
  variant?: string
  image: { src: string; alt: string }
  unitPrice: { amount: number; currency: string; formatted?: string }
  quantity: number
  minQuantity?: number
  maxQuantity?: number
  lineTotal?: { amount: number; currency: string; formatted?: string }
  giftWrappable?: boolean
  giftWrapped?: boolean
  onQuantityChange?: (quantity: number) => void
  onRemove?: () => void
  onMoveToWishlist?: () => void
  onToggleGiftWrap?: (wrapped: boolean) => void
  stockStatus?: 'in_stock' | 'low_stock' | 'out_of_stock'
  stockMessage?: string
  className?: string
  readOnly?: boolean
  removalLoading?: boolean
  quantityLoading?: boolean
}

const STOCK_TONE: Record<NonNullable<CartCardProps['stockStatus']>, string> = {
  in_stock: 'text-sage-700',
  low_stock: 'text-ember-700',
  out_of_stock: 'text-ember-700',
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

export function CartCard({
  id,
  href,
  title,
  variant,
  image,
  unitPrice,
  quantity,
  minQuantity = 1,
  maxQuantity = 99,
  lineTotal,
  giftWrappable = false,
  giftWrapped = false,
  onQuantityChange,
  onRemove,
  onMoveToWishlist,
  onToggleGiftWrap,
  stockStatus = 'in_stock',
  stockMessage,
  className,
  readOnly = false,
  removalLoading = false,
  quantityLoading = false,
}: CartCardProps) {
  const [internalQty, setInternalQty] = useState(quantity)
  const currentQty = readOnly ? quantity : internalQty
  const computedLineTotal = lineTotal ?? {
    amount: unitPrice.amount * currentQty,
    currency: unitPrice.currency,
  }
  const handleQtyChange = (next: number) => {
    const clamped = Math.max(minQuantity, Math.min(maxQuantity, next))
    setInternalQty(clamped)
    onQuantityChange?.(clamped)
  }
  const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const value = Number.parseInt(event.target.value, 10)
    if (Number.isNaN(value)) return
    handleQtyChange(value)
  }
  const stockClass = STOCK_TONE[stockStatus]

  return (
    <article
      className={cn(
        'flex flex-col gap-4 border-b border-stone-200 py-6 sm:flex-row sm:gap-6',
        quantityLoading ? 'opacity-60' : '',
        className,
      )}
      aria-labelledby={`cart-line-${id}-title`}
    >
      <Link
        href={href}
        aria-label={`${title}${variant ? `, ${variant}` : ''}`}
        className="block h-28 w-28 flex-shrink-0 overflow-hidden rounded-sm bg-paper-200 sm:h-32 sm:w-32"
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={image.src} alt={image.alt} loading="lazy" className="h-full w-full object-cover" />
      </Link>
      <div className="flex flex-1 flex-col gap-3">
        <div className="flex items-start justify-between gap-4">
          <div className="flex flex-col">
            <h3 id={`cart-line-${id}-title`} className="text-sm font-medium text-ink-900">
              <Link href={href} className="focus:outline-none focus-visible:underline">
                {title}
              </Link>
            </h3>
            {variant ? <p className="mt-0.5 text-xs text-ink-500">{variant}</p> : null}
            {stockStatus !== 'in_stock' ? (
              <p className={cn('mt-1 text-2xs font-medium uppercase tracking-wider', stockClass)} role="status">
                {stockMessage ?? (stockStatus === 'low_stock' ? 'Low stock' : 'Out of stock')}
              </p>
            ) : null}
          </div>
          <div className="text-right">
            <p className="text-sm font-medium text-ink-900" aria-label={`Line total ${formatPrice(computedLineTotal)}`}>
              {formatPrice(computedLineTotal)}
            </p>
            <p className="text-2xs uppercase tracking-wider text-ink-500" aria-label={`Unit price ${formatPrice(unitPrice)}`}>
              {formatPrice(unitPrice)} each
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <label htmlFor={`qty-${id}`} className="sr-only">
              Quantity for {title}
            </label>
            <div className="inline-flex items-center rounded-sm border border-stone-300 bg-paper-50" role="group">
              <button
                type="button"
                onClick={() => handleQtyChange(currentQty - 1)}
                disabled={readOnly || currentQty <= minQuantity}
                aria-label="Decrease quantity"
                className="flex h-9 w-9 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Minus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <input
                id={`qty-${id}`}
                type="number"
                inputMode="numeric"
                min={minQuantity}
                max={maxQuantity}
                value={currentQty}
                onChange={handleInputChange}
                disabled={readOnly}
                aria-live="polite"
                className="h-9 w-12 border-x border-stone-300 bg-paper-50 text-center text-sm text-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed"
              />
              <button
                type="button"
                onClick={() => handleQtyChange(currentQty + 1)}
                disabled={readOnly || currentQty >= maxQuantity}
                aria-label="Increase quantity"
                className="flex h-9 w-9 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>
          <div className="flex items-center gap-3 text-xs">
            {onMoveToWishlist ? (
              <button
                type="button"
                onClick={onMoveToWishlist}
                className="inline-flex items-center gap-1 text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
              >
                <Heart className="h-3.5 w-3.5" aria-hidden="true" />
                Save
              </button>
            ) : null}
            {onRemove ? (
              <button
                type="button"
                onClick={onRemove}
                disabled={removalLoading}
                aria-busy={removalLoading || undefined}
                className="inline-flex items-center gap-1 text-ink-700 transition-colors hover:text-ember-700 focus:outline-none focus-visible:underline disabled:opacity-50"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                Remove
              </button>
            ) : null}
          </div>
        </div>
        {giftWrappable ? (
          <label className="flex cursor-pointer items-center gap-2 text-xs text-ink-700">
            <input
              type="checkbox"
              checked={giftWrapped}
              onChange={e => onToggleGiftWrap?.(e.target.checked)}
              disabled={readOnly}
              className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-1 focus:ring-ink-900"
            />
            <Gift className="h-3.5 w-3.5" aria-hidden="true" />
            Add gift wrapping
          </label>
        ) : null}
      </div>
    </article>
  )
}
