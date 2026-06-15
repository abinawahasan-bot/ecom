import { describe, it, expect } from 'vitest'
import { SAMPLE_PAYMENT_METHODS } from './payment-sample-data'

describe('SAMPLE_PAYMENT_METHODS', () => {
  it('contains at least one Stripe method', () => {
    expect(SAMPLE_PAYMENT_METHODS.some((m) => m.provider === 'stripe')).toBe(true)
  })
  it('contains at least one Midtrans method', () => {
    expect(SAMPLE_PAYMENT_METHODS.some((m) => m.provider === 'midtrans')).toBe(true)
  })
  it('has unique method ids', () => {
    const ids = SAMPLE_PAYMENT_METHODS.map((m) => m.id)
    expect(new Set(ids).size).toBe(ids.length)
  })
  it('has Indonesian methods for ID', () => {
    const id = SAMPLE_PAYMENT_METHODS.filter((m) => (m.availableCountries as readonly string[]).includes('ID'))
    expect(id.length).toBeGreaterThan(0)
  })
  it('has global methods for US/GB', () => {
    const us = SAMPLE_PAYMENT_METHODS.filter((m) => (m.availableCountries as readonly string[]).includes('US'))
    expect(us.length).toBeGreaterThan(0)
  })
  it('uses valid fee currencies', () => {
    for (const method of SAMPLE_PAYMENT_METHODS) {
      expect(['USD', 'IDR']).toContain(method.feeCurrency)
    }
  })
})
