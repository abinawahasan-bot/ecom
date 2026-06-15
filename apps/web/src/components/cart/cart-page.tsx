'use client'

import { useCallback, useState } from 'react'
import { useCart } from './use-cart'
import { CartLineItem } from './cart-line-item'
import { CartSummaryPanel } from './cart-summary'
import { CartEmpty } from './cart-empty'
import {
  BulkRemoveFromCartButton,
} from './remove-from-cart-button'
import type { CartItem, CartShippingPolicy, CartTaxPolicy, CartDiscount } from './cart-types'

export interface CartPageProps {
  initialItems?: CartItem[]
  title?: string
  subtitle?: string
  showSelectAll?: boolean
  showBulkRemove?: boolean
  showMoveToWishlist?: boolean
  shippingPolicy?: CartShippingPolicy
  taxPolicy?: CartTaxPolicy
  discount?: CartDiscount
  checkoutHref?: string
  checkoutLabel?: string
  onCheckout?: () => void
  onRemove?: (lineId: string) => void
  onBulkRemove?: (lineIds: string[]) => void
  onMoveToWishlist?: (lineId: string) => void
  onUpdateQuantity?: (lineId: string, quantity: number) => void
  onClearAll?: () => void
  emptyMessage?: string
  ctaHref?: string
  ctaLabel?: string
  className?: string
}

export function CartPage({
  initialItems,
  title = 'Your bag',
  subtitle = 'Review your items and proceed to checkout when you are ready.',
  showSelectAll = true,
  showBulkRemove = true,
  showMoveToWishlist = true,
  shippingPolicy,
  taxPolicy,
  discount,
  checkoutHref,
  checkoutLabel,
  onCheckout,
  onRemove,
  onBulkRemove,
  onMoveToWishlist,
  onClearAll,
  emptyMessage,
  ctaHref,
  ctaLabel,
  className,
}: CartPageProps): React.ReactElement {
  const cart = useCart()
  const items = initialItems ?? cart.items
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  const handleSelectAll = useCallback(
    (selected: boolean) => {
      if (selected) {
        setSelectedIds(items.map(i => i.id))
      } else {
        setSelectedIds([])
      }
    },
    [items],
  )

  const handleSelectionChange = useCallback((id: string) => (selected: boolean) => {
    setSelectedIds(prev => (selected ? [...prev, id] : prev.filter(x => x !== id)))
  }, [])

  const handleBulkRemove = useCallback(() => {
    cart.removeMany(selectedIds)
    onBulkRemove?.(selectedIds)
    setSelectedIds([])
  }, [selectedIds, cart, onBulkRemove])

  const handleClearAll = useCallback(() => {
    cart.clear()
    onClearAll?.()
    setSelectedIds([])
  }, [cart, onClearAll])

  if (items.length === 0) {
    return (
      <div className={className}>
        <CartEmpty
          {...(title ? { title } : {})}
          {...(emptyMessage ? { message: emptyMessage } : {})}
          {...(ctaHref ? { ctaHref } : {})}
          {...(ctaLabel ? { ctaLabel } : {})}
        />
      </div>
    )
  }

  const allSelected = items.length > 0 && selectedIds.length === items.length

  return (
    <div className={className}>
      <div className="mb-6 flex flex-col gap-2 border-b border-stone-200 pb-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-2xs font-semibold uppercase tracking-widest text-ink-500">Bag</p>
          <h1 className="font-serif text-2xl text-ink-900 sm:text-3xl">{title}</h1>
          <p className="text-sm text-ink-500">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-3 text-xs">
          {showSelectAll ? (
            <label className="inline-flex cursor-pointer items-center gap-2 text-ink-700">
              <input
                type="checkbox"
                checked={allSelected}
                onChange={e => handleSelectAll(e.target.checked)}
                className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-1 focus:ring-ink-900"
                aria-label="Select all items"
              />
              <span>{allSelected ? 'Deselect all' : 'Select all'}</span>
            </label>
          ) : null}
          {showBulkRemove ? (
            <BulkRemoveFromCartButton
              lineIds={selectedIds}
              count={selectedIds.length}
              onRemove={handleBulkRemove}
            />
          ) : null}
          {onClearAll ? (
            <button
              type="button"
              onClick={handleClearAll}
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ember-600 hover:text-ember-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2"
            >
              Clear bag
            </button>
          ) : null}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_24rem]">
        <div className="flex flex-col gap-4">
          <ul className="flex flex-col gap-4" role="list">
            {items.map(item => (
              <li key={item.id}>
                <CartLineItem
                  item={item}
                  selectable={showBulkRemove}
                  selected={selectedIds.includes(item.id)}
                  onSelectionChange={handleSelectionChange(item.id)}
                  {...(onRemove ? { onRemove } : {})}
                  {...(onMoveToWishlist ? { onMoveToWishlist } : {})}
                  showRemove={true}
                  showMoveToWishlist={showMoveToWishlist}
                />
              </li>
            ))}
          </ul>
        </div>
        <div className="lg:sticky lg:top-6 lg:self-start">
          <CartSummaryPanel
            items={items}
            {...(shippingPolicy ? { shippingPolicy } : {})}
            {...(taxPolicy ? { taxPolicy } : {})}
            {...(discount ? { discount } : {})}
            showPromoCode={true}
            {...(checkoutHref ? { checkoutHref } : {})}
            {...(checkoutLabel ? { checkoutLabel } : {})}
            {...(onCheckout ? { onCheckout } : {})}
          />
        </div>
      </div>
    </div>
  )
}
