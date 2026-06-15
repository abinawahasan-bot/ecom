import { describe, expect, it } from 'vitest'
import { getTaxRate, calculateTax, formatTaxLabel } from './tax-helpers'
import {
  sampleTaxRates,
  sampleShippingAddress,
  sampleOrderItems,
} from './checkout-data'

describe('getTaxRate', () => {
  it('finds the exact country+region rate', () => {
    const rate = getTaxRate(sampleShippingAddress, sampleTaxRates)
    expect(rate.id).toBe('us-ny')
    expect(rate.rate).toBe(8.875)
  })

  it('falls back to country-only when no region match', () => {
    const address = { ...sampleShippingAddress, region: 'ZZ' }
    const rate = getTaxRate(address, sampleTaxRates)
    expect(rate.country).toBe('US')
  })

  it('falls back to wildcard rate when country not present', () => {
    const address = { ...sampleShippingAddress, countryCode: 'XX', country: 'Nowhere' }
    const rate = getTaxRate(address, sampleTaxRates)
    expect(rate.country).toBe('*')
    expect(rate.rate).toBe(0)
  })
})

describe('calculateTax', () => {
  it('returns zero tax when rate is zero', () => {
    const result = calculateTax({
      items: sampleOrderItems,
      address: { ...sampleShippingAddress, region: 'OR' },
      shipping: 0,
      shippingCurrency: 'USD',
      taxRates: sampleTaxRates,
    })
    expect(result.total).toBe(0)
  })

  it('applies rate to (subtotal - discount) + shipping when shipping taxable', () => {
    const subtotal = sampleOrderItems.reduce((s, i) => s + i.price * i.quantity, 0)
    const discount = 50
    const shipping = 9.99
    const result = calculateTax({
      items: sampleOrderItems,
      address: sampleShippingAddress,
      shipping,
      shippingCurrency: 'USD',
      taxRates: sampleTaxRates,
      discount,
    })
    const expected = ((subtotal - discount + shipping) * 8.875) / 100
    expect(result.total).toBeCloseTo(Math.round(expected * 100) / 100, 2)
  })

  it('skips shipping in tax base when appliesToShipping is false', () => {
    const subtotal = sampleOrderItems.reduce((s, i) => s + i.price * i.quantity, 0)
    const shipping = 9.99
    const result = calculateTax({
      items: sampleOrderItems,
      address: { ...sampleShippingAddress, region: 'FL' },
      shipping,
      shippingCurrency: 'USD',
      taxRates: sampleTaxRates,
    })
    const expected = (subtotal * 7) / 100
    expect(result.total).toBeCloseTo(Math.round(expected * 100) / 100, 2)
  })
})

describe('formatTaxLabel', () => {
  it('formats percentage when no label', () => {
    expect(formatTaxLabel(9.5)).toBe('9.5%')
  })
  it('combines label and percentage', () => {
    expect(formatTaxLabel(8.875, 'NY State')).toBe('NY State (8.875%)')
  })
})
