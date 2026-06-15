import { describe, it, expect } from 'vitest'
import { PAYMENT_CONFIG, getProviderConfig, isProviderEnabled } from './payment-config'

describe('PAYMENT_CONFIG', () => {
  it('has stripe and midtrans providers configured by default', () => {
    expect(PAYMENT_CONFIG.providers.stripe).toBeDefined()
    expect(PAYMENT_CONFIG.providers.midtrans).toBeDefined()
  })
  it('defaults to test mode', () => {
    expect(PAYMENT_CONFIG.enableTestMode).toBe(true)
  })
  it('has supported currencies', () => {
    expect(PAYMENT_CONFIG.supportedCurrencies.length).toBeGreaterThan(0)
    expect(PAYMENT_CONFIG.supportedCurrencies).toContain('USD')
  })
  it('has reasonable idempotency TTL', () => {
    expect(PAYMENT_CONFIG.idempotencyTtlSeconds).toBeGreaterThan(0)
  })
  it('has clock skew tolerance', () => {
    expect(PAYMENT_CONFIG.webhookClockSkewSeconds).toBeGreaterThan(0)
  })
  it('has refund window', () => {
    expect(PAYMENT_CONFIG.refundWindowDays).toBeGreaterThan(0)
  })
})

describe('getProviderConfig', () => {
  it('returns stripe config', () => {
    const cfg = getProviderConfig('stripe')
    expect(cfg.provider).toBe('stripe')
  })
  it('returns midtrans config', () => {
    const cfg = getProviderConfig('midtrans')
    expect(cfg.provider).toBe('midtrans')
  })
  it('throws for unknown provider', () => {
    // @ts-expect-error testing invalid input
    expect(() => getProviderConfig('unknown')).toThrow()
  })
})

describe('isProviderEnabled', () => {
  it('returns true for stripe', () => {
    expect(isProviderEnabled('stripe')).toBe(true)
  })
  it('returns true for midtrans', () => {
    expect(isProviderEnabled('midtrans')).toBe(true)
  })
  it('returns false if provider not in supported list', () => {
    const modified = { ...PAYMENT_CONFIG, supportedProviders: ['stripe' as const] }
    expect(isProviderEnabled('midtrans', modified)).toBe(false)
  })
})
