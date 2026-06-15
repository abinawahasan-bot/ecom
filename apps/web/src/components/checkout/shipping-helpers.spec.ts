import { describe, expect, it } from 'vitest'
import {
  calculateShipping,
  getAvailableShippingMethods,
  getCheapestShipping,
  getFastestShipping,
} from './shipping-helpers'
import {
  sampleShippingMethods,
  sampleOrderItems,
  sampleShippingAddress,
} from './checkout-data'

describe('calculateShipping', () => {
  it('returns the method price for a standard order under threshold', () => {
    const standard = sampleShippingMethods.find(m => m.id === 'standard')!
    const items = [{ ...sampleOrderItems[0]!, price: 50 }]
    const q = calculateShipping(standard, items, {
      address: sampleShippingAddress,
    })
    expect(q.method.id).toBe('standard')
    expect(q.free).toBe(false)
    expect(q.unavailable).toBe(false)
  })

  it('marks standard shipping free when subtotal >= freeThreshold', () => {
    const standard = sampleShippingMethods.find(m => m.id === 'standard')!
    const items = [
      { ...sampleOrderItems[0]!, price: 250 },
    ]
    const q = calculateShipping(standard, items, { address: sampleShippingAddress })
    expect(q.free).toBe(true)
    expect(q.price).toBe(0)
  })

  it('honors method.free flag for pickup', () => {
    const pickup = sampleShippingMethods.find(m => m.id === 'pickup')!
    const q = calculateShipping(pickup, sampleOrderItems, { address: sampleShippingAddress })
    expect(q.free).toBe(true)
    expect(q.price).toBe(0)
  })

  it('marks method unavailable for unsupported countries', () => {
    const intl = sampleShippingMethods.find(m => m.id === 'international')!
    const q = calculateShipping(intl, sampleOrderItems, {
      address: { ...sampleShippingAddress, countryCode: 'BR', country: 'Brazil' },
    })
    expect(q.unavailable).toBe(true)
    expect(q.unavailableReason).toBeTruthy()
  })

  it('zeroes out standard shipping when freeShippingCouponActive', () => {
    const standard = sampleShippingMethods.find(m => m.id === 'standard')!
    const q = calculateShipping(standard, sampleOrderItems, {
      address: sampleShippingAddress,
      freeShippingCouponActive: true,
    })
    expect(q.free).toBe(true)
    expect(q.price).toBe(0)
  })

  it('does not zero out non-standard methods under free-shipping coupon', () => {
    const express = sampleShippingMethods.find(m => m.id === 'express')!
    const q = calculateShipping(express, sampleOrderItems, {
      address: sampleShippingAddress,
      freeShippingCouponActive: true,
    })
    expect(q.free).toBe(false)
    expect(q.price).toBe(19.99)
  })

  it('formats estimated delivery as a date or range', () => {
    const standard = sampleShippingMethods.find(m => m.id === 'standard')!
    const q = calculateShipping(standard, sampleOrderItems, { address: sampleShippingAddress })
    expect(q.estimatedDelivery).toBeTruthy()
  })
})

describe('getAvailableShippingMethods', () => {
  it('returns one quote per method', () => {
    const quotes = getAvailableShippingMethods(sampleOrderItems, sampleShippingMethods, {
      address: sampleShippingAddress,
    })
    expect(quotes.length).toBe(sampleShippingMethods.length)
  })
})

describe('getCheapestShipping', () => {
  it('returns a zero-priced quote when free methods exist', () => {
    const cheapest = getCheapestShipping(sampleOrderItems, sampleShippingMethods)
    expect(cheapest).toBeDefined()
    expect(cheapest!.price).toBe(0)
  })
})

describe('getFastestShipping', () => {
  it('returns the method with the smallest min delivery days', () => {
    const fastest = getFastestShipping(sampleOrderItems, sampleShippingMethods)
    expect(fastest).toBeDefined()
    expect(fastest!.method.estimatedDaysMin).toBe(1)
  })
})
