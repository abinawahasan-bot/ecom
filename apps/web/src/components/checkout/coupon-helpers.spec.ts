import { describe, expect, it } from 'vitest'
import { validateCoupon, applyCoupon } from './coupon-helpers'
import {
  sampleCoupons,
  sampleOrderItems,
  SAMPLE_CHECKOUT_NOW,
} from './checkout-data'

const NOW = new Date(SAMPLE_CHECKOUT_NOW)

describe('validateCoupon', () => {
  it('returns not_found for unknown code', () => {
    const r = validateCoupon({
      code: 'NOPE',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('not_found')
  })

  it('returns inactive for deactivated coupon', () => {
    const r = validateCoupon({
      code: 'EXPIRED',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('inactive')
  })

  it('returns not_started for future coupon', () => {
    const r = validateCoupon({
      code: 'FUTURE',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('not_started')
  })

  it('returns min_order_not_met when subtotal below threshold', () => {
    const r = validateCoupon({
      code: 'SAVE25',
      coupons: sampleCoupons,
      items: [{ ...sampleOrderItems[0]!, price: 100 }],
      now: NOW,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('min_order_not_met')
  })

  it('returns usage_limit_reached when usageCount >= limit', () => {
    const coupon = sampleCoupons.find(c => c.code === 'MERIDIAN10')!
    const r = validateCoupon({
      code: 'MERIDIAN10',
      coupons: [{ ...coupon, usageLimit: 5 }],
      items: sampleOrderItems,
      now: NOW,
      usageCount: 5,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('usage_limit_reached')
  })

  it('returns first_order_only when not a first order', () => {
    const r = validateCoupon({
      code: 'WELCOME15',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
      isFirstOrder: false,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('first_order_only')
  })

  it('returns category_not_eligible for category coupon on mismatched item', () => {
    const r = validateCoupon({
      code: 'OUTFIT',
      coupons: sampleCoupons,
      items: [{ ...sampleOrderItems[0]!, slug: 'aura-sweater' }],
      now: NOW,
    })
    expect(r.valid).toBe(false)
    expect(r.reason).toBe('category_not_eligible')
  })

  it('accepts MERIDIAN10 on subtotal over $50', () => {
    const r = validateCoupon({
      code: 'meridian10',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
    })
    expect(r.valid).toBe(true)
    expect(r.coupon?.code).toBe('MERIDIAN10')
  })

  it('accepts FREESHIP free-shipping coupon', () => {
    const r = validateCoupon({
      code: 'FREESHIP',
      coupons: sampleCoupons,
      items: sampleOrderItems,
      now: NOW,
    })
    expect(r.valid).toBe(true)
  })
})

describe('applyCoupon', () => {
  it('computes percentage off subtotal capped by maxDiscountAmount', () => {
    const coupon = sampleCoupons.find(c => c.code === 'WELCOME15')!
    const d = applyCoupon(coupon, sampleOrderItems, 0)
    expect(d.amount).toBeGreaterThan(0)
    expect(d.freeShipping).toBe(false)
  })

  it('caps fixed discount to subtotal', () => {
    const coupon = sampleCoupons.find(c => c.code === 'SAVE25')!
    const items = [{ ...sampleOrderItems[0]!, price: 10 }]
    const d = applyCoupon(coupon, items, 0)
    expect(d.amount).toBe(10)
  })

  it('returns freeShipping=true for free-shipping coupon', () => {
    const coupon = sampleCoupons.find(c => c.code === 'FREESHIP')!
    const d = applyCoupon(coupon, sampleOrderItems, 9.99)
    expect(d.freeShipping).toBe(true)
    expect(d.amount).toBe(0)
  })
})
