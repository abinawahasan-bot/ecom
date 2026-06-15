'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { ShoppingBag, ArrowRight } from 'lucide-react'
import { Drawer, DrawerClose } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'
import { useCart } from './use-cart'
import { CartLineItem } from './cart-line-item'
import { CartEmpty } from './cart-empty'
import { CartSummaryPanel } from './cart-summary'
import type { CartItem } from './cart-types'

export interface CartDrawerProps {
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  trigger?: ReactNode
  title?: ReactNode
  description?: ReactNode
  items?: CartItem[]
  showSummary?: boolean
  showCheckoutButton?: boolean
  checkoutHref?: string
  checkoutLabel?: ReactNode
  onCheckout?: () => void
  viewBagHref?: string
  viewBagLabel?: ReactNode
  freeShippingThreshold?: number
  shippingLabel?: ReactNode
  className?: string
}

export function CartDrawer({
  open,
  defaultOpen,
  onOpenChange,
  trigger,
  title = 'Your bag',
  description,
  items: itemsProp,
  showSummary = false,
  showCheckoutButton = true,
  checkoutHref = '/checkout',
  checkoutLabel = 'Checkout',
  onCheckout,
  viewBagHref = '/cart',
  viewBagLabel = 'View full bag',
  freeShippingThreshold = 100,
  shippingLabel = 'Free shipping on orders over',
  className,
}: CartDrawerProps): React.ReactElement {
  const cart = useCart()
  const isControlled = open !== undefined
  const [, setInternalOpen] = useState(false)
  const setOpen = (next: boolean) => {
    if (!isControlled) setInternalOpen(next)
    onOpenChange?.(next)
  }

  const items = itemsProp ?? cart.items
  const hasItems = items.length > 0

  const defaultTrigger = (
    <button
      type="button"
      onClick={() => setOpen(true)}
      aria-label="Open shopping bag"
      className="relative inline-flex h-9 w-9 items-center justify-center rounded-sm text-ink-700 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
    >
      <ShoppingBag className="h-4 w-4" aria-hidden="true" />
      {cart.itemCount > 0 ? (
        <span
          className="absolute -right-1 -top-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-ink-900 px-1 text-2xs font-semibold text-paper-100"
          aria-label={`${cart.itemCount} items in bag`}
        >
          {cart.itemCount}
        </span>
      ) : null}
    </button>
  )

  return (
    <Drawer
      {...(open !== undefined ? { open } : {})}
      {...(defaultOpen !== undefined ? { defaultOpen } : {})}
      onOpenChange={setOpen}
      title={title}
      {...(description ? { description } : {})}
      side="right"
      size="lg"
      trigger={trigger ?? defaultTrigger}
      {...(className ? { className } : {})}
    >
      {hasItems ? (
        <div className="flex h-full flex-col">
          <div className="flex flex-col gap-3">
            <div
              className="flex items-center justify-between rounded-sm bg-paper-100 px-3 py-2 text-2xs"
              role="status"
              aria-live="polite"
            >
              {cart.itemCount >= (freeShippingThreshold ?? 0) ? (
                <span className="font-medium uppercase tracking-wider text-sage-700">
                  You qualify for free shipping
                </span>
              ) : (
                <span className="font-medium uppercase tracking-wider text-ink-700">
                  {shippingLabel} ${freeShippingThreshold}
                </span>
              )}
            </div>
            <ul className="flex flex-col gap-3">
              {items.map(item => (
                <li key={item.id}>
                  <CartLineItem
                    item={item}
                    showVariantPicker={false}
                    showQuantityStepper={true}
                    showRemove={true}
                    showMoveToWishlist={true}
                    layout="compact"
                  />
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-4 flex flex-col gap-3 border-t border-stone-200 pt-4">
            {showSummary ? (
              <CartSummaryPanel
                items={items}
                showTitle={false}
                showCheckoutButton={false}
                dense
              />
            ) : null}
            <div className="flex items-center justify-between gap-3 text-sm">
              <span className="text-ink-700">Subtotal</span>
              <span className="font-medium text-ink-900">
                {cart.summary().subtotal.formatted ??
                  `${cart.summary().subtotal.amount.toFixed(2)} ${cart.summary().subtotal.currency}`}
              </span>
            </div>
            <p className="text-2xs text-ink-500">Taxes and shipping calculated at checkout.</p>
            {showCheckoutButton ? (
              onCheckout ? (
                <button
                  type="button"
                  onClick={onCheckout}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm bg-ink-900 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {checkoutLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              ) : (
                <Link
                  href={checkoutHref}
                  className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm bg-ink-900 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  {checkoutLabel}
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )
            ) : null}
            <DrawerClose
              className={cn(
                'inline-flex h-10 w-full items-center justify-center rounded-sm border border-ink-900 px-4 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
              )}
            >
              {viewBagLabel}
            </DrawerClose>
          </div>
        </div>
      ) : (
        <div className="flex h-full flex-col">
          <CartEmpty
            ctaHref="/shop"
            ctaLabel="Start shopping"
            suggestionHref={viewBagHref}
            suggestionLabel={typeof viewBagLabel === 'string' ? viewBagLabel : 'View bag'}
          />
        </div>
      )}
    </Drawer>
  )
}
