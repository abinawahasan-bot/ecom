'use client'

import { useMemo } from 'react'
import { ShippingMethodCard } from './shipping-method-card'
import { getAvailableShippingMethods } from './shipping-helpers'
import type {
  Address,
  Coupon,
  OrderItem,
  ShippingMethod,
  ShippingQuote,
} from './checkout-types'

export interface ShippingSelectorProps {
  methods: ShippingMethod[]
  items: OrderItem[]
  address: Address | null
  currency: string
  appliedCoupon?: Coupon | null
  selectedMethodId?: string | undefined
  onSelect: (method: ShippingMethod) => void
  className?: string | undefined
  title?: string
  formatPrice?: ((amount: number, currency: string) => string) | undefined
}

export function ShippingSelector({
  methods,
  items,
  address,
  currency: _currency,
  appliedCoupon = null,
  selectedMethodId,
  onSelect,
  className,
  title = 'Shipping method',
  formatPrice,
}: ShippingSelectorProps): React.ReactElement {
  const freeShippingCouponActive = appliedCoupon?.type === 'free_shipping'

  const quotes = useMemo<ShippingQuote[]>(() => {
    return getAvailableShippingMethods(items, methods, {
      ...(address ? { address } : {}),
      freeShippingCouponActive,
    })
  }, [items, methods, address, freeShippingCouponActive])

  return (
    <fieldset className={className}>
      <legend className="font-serif text-lg text-ink-900">{title}</legend>
      <div className="mt-3 flex flex-col gap-2" role="radiogroup" aria-label={title}>
        {quotes.map(quote => {
          const method = quote.method
          return (
            <ShippingMethodCard
              key={method.id}
              method={method}
              quote={quote}
              selected={selectedMethodId === method.id}
              onSelect={onSelect}
              {...(formatPrice ? { formatPrice } : {})}
            />
          )
        })}
      </div>
    </fieldset>
  )
}
