'use client'

import { Truck, Plane, Store, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { ShippingMethod, ShippingQuote } from './checkout-types'

const ICONS: Record<string, React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>> = {
  standard: Truck,
  express: Truck,
  overnight: Plane,
  international: Plane,
  pickup: Store,
}

function pickIcon(methodId: string): React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> {
  return ICONS[methodId] ?? Truck
}

export interface ShippingMethodCardProps {
  method: ShippingMethod
  quote?: ShippingQuote
  selected?: boolean
  onSelect?: (method: ShippingMethod) => void
  className?: string
  formatPrice?: (amount: number, currency: string) => string
  showEstimate?: boolean
}

export function ShippingMethodCard({
  method,
  quote,
  selected = false,
  onSelect,
  className,
  formatPrice,
  showEstimate = true,
}: ShippingMethodCardProps): React.ReactElement {
  const Icon = pickIcon(method.id)
  const isFree = quote?.free ?? method.free ?? false
  const price = quote?.price ?? method.price
  const currency = quote?.currency ?? method.currency
  const unavailable = quote?.unavailable ?? false

  const format = formatPrice ?? defaultFormatPrice
  const priceLabel = isFree
    ? 'Free'
    : `${format(price, currency)}`

  const card = (
    <div
      className={cn(
        'flex items-start gap-3 border p-4 transition-colors',
        selected
          ? 'border-ink-900 bg-paper-100'
          : 'border-stone-200 bg-paper-50 hover:border-stone-300',
        unavailable && 'cursor-not-allowed opacity-50',
        className,
      )}
      aria-disabled={unavailable}
    >
      <div className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-sm border border-stone-200 bg-paper-100 text-ink-700">
        <Icon className="h-4 w-4" aria-hidden={true} />
      </div>
      <div className="flex flex-1 flex-col gap-1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium text-ink-900">{method.name}</span>
            {method.badge ? (
              <span className="rounded-sm bg-paper-200 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wider text-ink-700">
                {method.badge}
              </span>
            ) : null}
          </div>
          <span className={cn('text-sm font-medium', isFree ? 'text-sage-700' : 'text-ink-900')}>
            {priceLabel}
          </span>
        </div>
        <p className="text-xs text-ink-500">{method.description}</p>
        {showEstimate ? (
          <p className="text-2xs uppercase tracking-wider text-ink-500">
            {method.estimatedDaysMin === method.estimatedDaysMax
              ? `${method.estimatedDaysMin} business day${method.estimatedDaysMin === 1 ? '' : 's'}`
              : `${method.estimatedDaysMin}–${method.estimatedDaysMax} business days`}
            {quote?.estimatedDelivery ? ` · arrives ${quote.estimatedDelivery}` : ''}
          </p>
        ) : null}
        {unavailable && quote?.unavailableReason ? (
          <p className="text-2xs text-ember-700">{quote.unavailableReason}</p>
        ) : null}
      </div>
      {onSelect ? (
        <span
          className={cn(
            'mt-1 inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2',
            selected ? 'border-ink-900 bg-ink-900' : 'border-stone-300 bg-paper-50',
          )}
          aria-hidden={true}
        >
          {selected ? <Check className="h-2.5 w-2.5 text-paper-100" /> : null}
        </span>
      ) : null}
    </div>
  )

  if (onSelect && !unavailable) {
    return (
      <button
        type="button"
        onClick={() => onSelect(method)}
        aria-pressed={selected}
        className="w-full text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
      >
        {card}
      </button>
    )
  }
  return card
}

function defaultFormatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
