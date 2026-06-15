'use client'

import { useMemo, type ReactNode } from 'react'
import { ShoppingBag, Tag, Truck, Receipt, Lock } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCart } from './use-cart'
import type { CartItem, CartItemPrice, CartSummary as CartSummaryType } from './cart-types'

export interface CartSummaryPanelProps {
  items?: CartItem[]
  showTitle?: boolean
  title?: ReactNode
  showItemCount?: boolean
  showSavings?: boolean
  showSubtotal?: boolean
  showShipping?: boolean
  showTax?: boolean
  showFreeShippingProgress?: boolean
  showPromoCode?: boolean
  promoCode?: string
  onPromoCodeChange?: (value: string) => void
  onPromoCodeApply?: (value: string) => void
  promoApplying?: boolean
  promoError?: string
  promoAppliedLabel?: ReactNode
  appliedPromoCode?: string
  showCheckoutButton?: boolean
  checkoutHref?: string
  checkoutLabel?: ReactNode
  onCheckout?: () => void
  checkoutDisabled?: boolean
  checkoutNote?: ReactNode
  showContinueShopping?: boolean
  continueShoppingHref?: string
  continueShoppingLabel?: ReactNode
  shippingPolicy?: import('./cart-types').CartShippingPolicy
  taxPolicy?: import('./cart-types').CartTaxPolicy
  discount?: import('./cart-types').CartDiscount
  className?: string
  dense?: boolean
}

function formatPrice(price: CartItemPrice | undefined): string {
  if (!price) return ''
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

function SummaryRow({
  label,
  value,
  icon,
  emphasis = 'normal',
  className,
}: {
  label: ReactNode
  value: ReactNode
  icon?: ReactNode
  emphasis?: 'normal' | 'strong' | 'muted' | 'savings'
  className?: string
}): React.ReactElement {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-3 py-1.5 text-sm',
        emphasis === 'strong' && 'border-t border-stone-200 pt-3 text-base font-medium text-ink-900',
        emphasis === 'muted' && 'text-ink-500',
        emphasis === 'savings' && 'text-sage-700',
        className,
      )}
    >
      <span className="inline-flex items-center gap-1.5">
        {icon}
        {label}
      </span>
      <span>{value}</span>
    </div>
  )
}

export function CartSummaryPanel({
  items: itemsProp,
  showTitle = true,
  title = 'Order summary',
  showItemCount = true,
  showSavings = true,
  showSubtotal = true,
  showShipping = true,
  showTax = true,
  showFreeShippingProgress = true,
  showPromoCode = false,
  promoCode = '',
  onPromoCodeChange,
  onPromoCodeApply,
  promoApplying = false,
  promoError,
  promoAppliedLabel,
  appliedPromoCode,
  showCheckoutButton = true,
  checkoutHref,
  checkoutLabel = 'Secure checkout',
  onCheckout,
  checkoutDisabled = false,
  checkoutNote,
  showContinueShopping = true,
  continueShoppingHref = '/shop',
  continueShoppingLabel = 'Continue shopping',
  shippingPolicy,
  taxPolicy,
  discount,
  className,
  dense = false,
}: CartSummaryPanelProps): React.ReactElement {
  const cart = useCart()
  const items = itemsProp ?? cart.items

  const summary: CartSummaryType = useMemo(() => {
    return cart.summary({ ...(shippingPolicy ? { shippingPolicy } : {}), ...(taxPolicy ? { taxPolicy } : {}), ...(discount ? { discount } : {}) })
  }, [cart, items, shippingPolicy, taxPolicy, discount])

  const hasItems = items.length > 0

  const checkoutButton = (
    <button
      type="button"
      onClick={onCheckout}
      disabled={!hasItems || checkoutDisabled}
      className={cn(
        'inline-flex w-full items-center justify-center gap-2 rounded-sm bg-ink-900 px-5 py-3 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        dense && 'py-2.5 text-2xs',
      )}
    >
      <Lock className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{checkoutLabel}</span>
    </button>
  )

  return (
    <aside
      className={cn(
        'flex flex-col gap-4 border border-stone-200 bg-paper-50 p-5 sm:p-6',
        className,
      )}
      aria-label="Order summary"
    >
      {showTitle ? (
        <div className="flex items-center gap-2 border-b border-stone-200 pb-3">
          <Receipt className="h-4 w-4 text-ink-700" aria-hidden="true" />
          <h2 className="font-serif text-lg text-ink-900">{title}</h2>
        </div>
      ) : null}

      {showFreeShippingProgress && summary.freeShippingThreshold ? (
        <div className="flex flex-col gap-1.5 rounded-sm bg-paper-100 p-3">
          {summary.amountToFreeShipping ? (
            <p className="text-2xs font-medium uppercase tracking-wider text-ink-700">
              Add{' '}
              <span className="text-ink-900">
                {formatPrice(summary.amountToFreeShipping)}
              </span>{' '}
              for free shipping
            </p>
          ) : (
            <p className="text-2xs font-medium uppercase tracking-wider text-sage-700">
              You qualify for free shipping
            </p>
          )}
          <div
            className="h-1.5 w-full overflow-hidden rounded-full bg-stone-200"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={summary.freeShippingThreshold.amount}
            aria-valuenow={Math.min(summary.subtotal.amount, summary.freeShippingThreshold.amount)}
            aria-label="Free shipping progress"
          >
            <div
              className="h-full bg-ink-900 transition-all"
              style={{
                width: `${Math.min(
                  100,
                  (summary.subtotal.amount / summary.freeShippingThreshold.amount) * 100,
                )}%`,
              }}
            />
          </div>
        </div>
      ) : null}

      <div className="flex flex-col">
        {showItemCount ? (
          <SummaryRow
            icon={<ShoppingBag className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />}
            label={
              <span>
                Items{' '}
                <span className="text-ink-500">
                  ({summary.itemCount} {summary.itemCount === 1 ? 'unit' : 'units'})
                </span>
              </span>
            }
            value={summary.uniqueItemCount}
          />
        ) : null}
        {showSubtotal ? (
          <SummaryRow
            label="Subtotal"
            value={formatPrice(summary.subtotal)}
          />
        ) : null}
        {showSavings && summary.savings.amount > 0 ? (
          <SummaryRow
            label="Savings"
            value={`−${formatPrice(summary.savings)}`}
            emphasis="savings"
          />
        ) : null}
        {summary.discount ? (
          <SummaryRow
            icon={<Tag className="h-3.5 w-3.5 text-sage-700" aria-hidden="true" />}
            label={
              <span>
                Discount{' '}
                <span className="text-ink-500">({summary.discount.code})</span>
              </span>
            }
            value={
              summary.discountTotal
                ? `−${formatPrice(summary.discountTotal)}`
                : formatPrice({ amount: 0, currency: summary.currency })
            }
            emphasis="savings"
          />
        ) : null}
        {showShipping ? (
          <SummaryRow
            icon={<Truck className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />}
            label={summary.shippingLabel ?? (summary.shippingFree ? 'Shipping' : 'Standard shipping')}
            value={
              summary.shippingFree
                ? 'Free'
                : summary.shipping
                  ? formatPrice(summary.shipping)
                  : '—'
            }
          />
        ) : null}
        {showTax && summary.tax ? (
          <SummaryRow
            label={summary.taxLabel ?? 'Estimated tax'}
            value={formatPrice(summary.tax)}
            emphasis="muted"
          />
        ) : null}
        <SummaryRow
          label="Estimated total"
          value={formatPrice(summary.estimatedTotal)}
          emphasis="strong"
        />
      </div>

      {showPromoCode ? (
        <div className="flex flex-col gap-1.5 border-t border-stone-200 pt-3">
          <label
            htmlFor="cart-promo-code"
            className="text-2xs font-semibold uppercase tracking-widest text-ink-500"
          >
            Promo code
          </label>
          {appliedPromoCode ? (
            <div className="flex items-center justify-between gap-2 rounded-sm border border-sage-200 bg-sage-100 px-3 py-2 text-xs text-sage-700">
              <span className="inline-flex items-center gap-1">
                <Tag className="h-3 w-3" aria-hidden="true" />
                {promoAppliedLabel ?? `Code ${appliedPromoCode} applied`}
              </span>
            </div>
          ) : (
            <div className="flex items-stretch gap-2">
              <input
                id="cart-promo-code"
                type="text"
                value={promoCode}
                onChange={e => onPromoCodeChange?.(e.target.value)}
                placeholder="Enter code"
                className="h-10 flex-1 rounded-sm border border-stone-300 bg-paper-100 px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                aria-invalid={Boolean(promoError)}
                aria-describedby={promoError ? 'cart-promo-error' : undefined}
              />
              <button
                type="button"
                onClick={() => promoCode && onPromoCodeApply?.(promoCode)}
                disabled={!promoCode || promoApplying}
                aria-busy={promoApplying || undefined}
                className="inline-flex h-10 items-center justify-center rounded-sm border border-ink-900 px-4 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {promoApplying ? 'Applying…' : 'Apply'}
              </button>
            </div>
          )}
          {promoError ? (
            <p id="cart-promo-error" className="text-2xs text-ember-700" role="alert">
              {promoError}
            </p>
          ) : null}
        </div>
      ) : null}

      {showCheckoutButton ? (
        <div className="flex flex-col gap-2 border-t border-stone-200 pt-4">
          {checkoutHref ? (
            <a
              href={checkoutHref}
              className={cn(
                'inline-flex w-full items-center justify-center gap-2 rounded-sm bg-ink-900 px-5 py-3 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
                (!hasItems || checkoutDisabled) && 'pointer-events-none opacity-50',
                dense && 'py-2.5 text-2xs',
              )}
              aria-disabled={!hasItems || checkoutDisabled}
            >
              <Lock className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{checkoutLabel}</span>
            </a>
          ) : (
            checkoutButton
          )}
          {checkoutNote ? (
            <p className="text-2xs text-ink-500" role="note">
              {checkoutNote}
            </p>
          ) : null}
        </div>
      ) : null}

      {showContinueShopping ? (
        <a
          href={continueShoppingHref}
          className="text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
        >
          ← {continueShoppingLabel}
        </a>
      ) : null}
    </aside>
  )
}
