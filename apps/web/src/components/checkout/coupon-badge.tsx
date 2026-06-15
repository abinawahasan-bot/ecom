'use client'

import { Tag, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Coupon } from './checkout-types'

export interface CouponBadgeProps {
  coupon: Coupon
  onRemove?: () => void
  className?: string
  showDescription?: boolean
}

export function CouponBadge({
  coupon,
  onRemove,
  className,
  showDescription = true,
}: CouponBadgeProps): React.ReactElement {
  return (
    <div
      className={cn(
        'flex items-center justify-between gap-2 rounded-sm border border-sage-200 bg-sage-50 px-3 py-2',
        className,
      )}
    >
      <span className="flex flex-col gap-0.5 text-sm font-medium text-sage-700">
        <span className="flex items-center gap-1.5">
          <Tag className="h-3.5 w-3.5" aria-hidden={true} />
          {coupon.code}
        </span>
        {showDescription ? (
          <span className="text-2xs font-normal text-sage-700/80">
            {coupon.description || describeCoupon(coupon)}
          </span>
        ) : null}
      </span>
      {onRemove ? (
        <button
          type="button"
          onClick={onRemove}
          className="inline-flex items-center gap-1 text-2xs font-semibold uppercase tracking-wider text-sage-700 transition-colors hover:text-sage-800 focus:outline-none focus-visible:underline"
          aria-label={`Remove coupon ${coupon.code}`}
        >
          <X className="h-3 w-3" aria-hidden={true} />
          Remove
        </button>
      ) : null}
    </div>
  )
}

function describeCoupon(coupon: Coupon): string {
  switch (coupon.type) {
    case 'percentage':
      return `${coupon.value}% off`
    case 'fixed':
      return `$${coupon.value.toFixed(2)} off`
    case 'free_shipping':
      return 'Free shipping'
    case 'bogo':
      return 'Buy one, get one'
    default:
      return 'Discount'
  }
}
