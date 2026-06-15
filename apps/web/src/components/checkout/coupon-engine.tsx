'use client'

import { useState, useTransition } from 'react'
import { CouponInput } from './coupon-input'
import { CouponBadge } from './coupon-badge'
import {
  validateCoupon,
  applyCoupon,
  type CouponInvalidReason,
} from './coupon-helpers'
import type { Coupon, OrderItem } from './checkout-types'

export interface CouponEngineProps {
  coupons: Coupon[]
  items: OrderItem[]
  shipping: number
  appliedCoupon: Coupon | null
  onApply: (coupon: Coupon) => void
  onRemove: () => void
  className?: string
  title?: string
  showDescription?: boolean
  isFirstOrder?: boolean
  usageCount?: number
}

export function CouponEngine({
  coupons,
  items,
  shipping,
  appliedCoupon,
  onApply,
  onRemove,
  className,
  title = 'Promotion code',
  showDescription = true,
  isFirstOrder,
  usageCount,
}: CouponEngineProps): React.ReactElement {
  const [error, setError] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()

  const handleApply = (code: string): void => {
    startTransition(() => {
      const result = validateCoupon({
        code,
        coupons,
        items,
        ...(isFirstOrder !== undefined ? { isFirstOrder } : {}),
        ...(usageCount !== undefined ? { usageCount } : {}),
      })
      if (!result.valid || !result.coupon) {
        setError(formatReason(result.reason))
        return
      }
      const applied = applyCoupon(result.coupon, items, shipping)
      onApply(applied.coupon)
      setError(null)
    })
  }

  if (appliedCoupon) {
    return (
      <div className={className}>
        <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
          {title}
        </h3>
        <div className="mt-2">
          <CouponBadge
            coupon={appliedCoupon}
            onRemove={() => {
              onRemove()
              setError(null)
            }}
            showDescription={showDescription}
          />
        </div>
      </div>
    )
  }

  return (
    <div className={className}>
      <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
        {title}
      </h3>
      <div className="mt-2">
        <CouponInput onApply={handleApply} error={error} loading={isPending} />
      </div>
    </div>
  )
}

function formatReason(reason?: CouponInvalidReason): string {
  switch (reason) {
    case 'not_found':
      return 'Coupon code not found.'
    case 'inactive':
      return 'This coupon is no longer active.'
    case 'expired':
      return 'This coupon has expired.'
    case 'not_started':
      return 'This coupon is not yet available.'
    case 'usage_limit_reached':
      return 'This coupon has reached its usage limit.'
    case 'min_order_not_met':
      return 'This coupon requires a higher order amount.'
    case 'product_not_eligible':
      return 'This coupon cannot be applied to one or more items in your cart.'
    case 'category_not_eligible':
      return 'This coupon cannot be applied to items in this category.'
    case 'first_order_only':
      return 'This coupon is only valid on a first order.'
    default:
      return 'Coupon cannot be applied.'
  }
}
