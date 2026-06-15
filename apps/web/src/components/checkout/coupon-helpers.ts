import type {
  Coupon,
  CouponDiscount,
  CouponInvalidReason,
  CouponValidation,
  OrderItem,
} from './checkout-types'

export type { CouponInvalidReason }

export interface CouponValidationInput {
  code: string
  coupons: Coupon[]
  items: OrderItem[]
  isFirstOrder?: boolean
  now?: Date
  usageCount?: number
}

export function validateCoupon(input: CouponValidationInput): CouponValidation {
  const code = input.code.trim().toUpperCase()
  if (!code) {
    return { valid: false, reason: 'not_found' as CouponInvalidReason, message: 'Enter a code' }
  }
  const coupon = input.coupons.find(c => c.code.toUpperCase() === code)
  if (!coupon) {
    return { valid: false, reason: 'not_found', message: `Code "${input.code}" not found` }
  }
  if (!coupon.active) {
    return { valid: false, reason: 'inactive', message: 'This code is no longer active' }
  }
  const now = input.now ?? new Date()
  if (coupon.expiresAt && new Date(coupon.expiresAt) < now) {
    return { valid: false, reason: 'expired', message: 'This code has expired' }
  }
  if (coupon.startsAt && new Date(coupon.startsAt) > now) {
    return { valid: false, reason: 'not_started', message: 'This code is not yet active' }
  }
  if (
    coupon.usageLimit !== undefined &&
    input.usageCount !== undefined &&
    input.usageCount >= coupon.usageLimit
  ) {
    return { valid: false, reason: 'usage_limit_reached', message: 'This code has reached its usage limit' }
  }
  const subtotal = input.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  if (coupon.minOrderAmount !== undefined && subtotal < coupon.minOrderAmount) {
    return {
      valid: false,
      reason: 'min_order_not_met',
      message: `Add $${(coupon.minOrderAmount - subtotal).toFixed(2)} more to use this code`,
    }
  }
  if (coupon.appliesToProducts && coupon.appliesToProducts.length > 0) {
    const eligible = input.items.some(i => coupon.appliesToProducts?.includes(i.productId))
    if (!eligible) {
      return { valid: false, reason: 'product_not_eligible', message: 'This code does not apply to items in your bag' }
    }
  }
  if (coupon.appliesToCategories && coupon.appliesToCategories.length > 0) {
    const eligible = input.items.some(i =>
      i.productId.startsWith('p-') && coupon.appliesToCategories?.some(c => i.slug.includes(c)),
    )
    if (!eligible) {
      return { valid: false, reason: 'category_not_eligible', message: 'This code does not apply to items in your bag' }
    }
  }
  if (coupon.firstOrderOnly && input.isFirstOrder === false) {
    return { valid: false, reason: 'first_order_only', message: 'This code is for first orders only' }
  }
  return { valid: true, coupon, message: `${coupon.label} applied` }
}

export function applyCoupon(
  coupon: Coupon,
  items: OrderItem[],
  _shipping: number,
): CouponDiscount {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const currency = items[0]?.price ? 'USD' : 'USD'
  if (coupon.type === 'percentage') {
    let amount = roundCurrency((subtotal * coupon.value) / 100)
    if (coupon.maxDiscountAmount !== undefined && amount > coupon.maxDiscountAmount) {
      amount = roundCurrency(coupon.maxDiscountAmount)
    }
    return {
      coupon,
      amount,
      currency,
      freeShipping: false,
      appliesToProducts: false,
      label: `${coupon.label} (−$${amount.toFixed(2)})`,
    }
  }
  if (coupon.type === 'fixed') {
    const amount = Math.min(roundCurrency(coupon.value), subtotal)
    return {
      coupon,
      amount,
      currency,
      freeShipping: false,
      appliesToProducts: false,
      label: `${coupon.label} (−$${amount.toFixed(2)})`,
    }
  }
  if (coupon.type === 'free_shipping') {
    return {
      coupon,
      amount: 0,
      currency,
      freeShipping: true,
      appliesToProducts: false,
      label: `${coupon.label} (free shipping)`,
    }
  }
  return {
    coupon,
    amount: 0,
    currency,
    freeShipping: false,
    appliesToProducts: true,
    label: coupon.label,
  }
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}
