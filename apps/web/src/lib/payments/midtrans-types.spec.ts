import { describe, it, expect } from 'vitest'
import {
  midtransErrorToPaymentError,
  midtransPaymentTypeToInternal,
  internalKindToMidtransPaymentType,
  midtransStatusToPaymentStatus,
  midtransGrossAmount,
  midtransAmountToInternal,
} from './midtrans-types'

describe('midtransErrorToPaymentError', () => {
  it('returns api_error for 500', () => {
    const err = midtransErrorToPaymentError('500', 'Internal error', 500)
    expect(err.type).toBe('api_error')
    expect(err.retriable).toBe(true)
  })
  it('returns invalid_request_error for 400', () => {
    const err = midtransErrorToPaymentError('400', 'Bad request', 400)
    expect(err.type).toBe('invalid_request_error')
  })
  it('is retriable on 429', () => {
    const err = midtransErrorToPaymentError('429', 'Rate limited', 429)
    expect(err.retriable).toBe(true)
  })
})

describe('midtransPaymentTypeToInternal', () => {
  it('maps credit_card to card', () => {
    expect(midtransPaymentTypeToInternal('credit_card')).toBe('card')
  })
  it('maps VA types to virtual_account', () => {
    expect(midtransPaymentTypeToInternal('bca_va')).toBe('virtual_account')
    expect(midtransPaymentTypeToInternal('bni_va')).toBe('virtual_account')
    expect(midtransPaymentTypeToInternal('mandiri_va')).toBe('virtual_account')
  })
  it('maps e-wallets', () => {
    expect(midtransPaymentTypeToInternal('gopay')).toBe('e_wallet')
    expect(midtransPaymentTypeToInternal('shopeepay')).toBe('e_wallet')
  })
  it('maps convenience stores', () => {
    expect(midtransPaymentTypeToInternal('indomaret')).toBe('convenience_store')
    expect(midtransPaymentTypeToInternal('alfamart')).toBe('convenience_store')
  })
})

describe('internalKindToMidtransPaymentType', () => {
  it('maps card to credit_card', () => {
    expect(internalKindToMidtransPaymentType('card')).toBe('credit_card')
  })
  it('maps e_wallet to gopay', () => {
    expect(internalKindToMidtransPaymentType('e_wallet')).toBe('gopay')
  })
  it('returns null for unknown', () => {
    expect(internalKindToMidtransPaymentType('apple_pay')).toBeNull()
  })
})

describe('midtransStatusToPaymentStatus', () => {
  it('maps capture/settlement to succeeded', () => {
    expect(midtransStatusToPaymentStatus('capture')).toBe('succeeded')
    expect(midtransStatusToPaymentStatus('settlement')).toBe('succeeded')
  })
  it('maps cancel to cancelled', () => {
    expect(midtransStatusToPaymentStatus('cancel')).toBe('cancelled')
  })
  it('maps expire to expired', () => {
    expect(midtransStatusToPaymentStatus('expire')).toBe('expired')
  })
  it('maps refund/partial_refund', () => {
    expect(midtransStatusToPaymentStatus('refund')).toBe('refunded')
    expect(midtransStatusToPaymentStatus('partial_refund')).toBe('partially_refunded')
  })
  it('overrides to failed on fraud deny', () => {
    expect(midtransStatusToPaymentStatus('capture', 'deny')).toBe('failed')
  })
})

describe('midtransGrossAmount', () => {
  it('rounds for IDR', () => {
    expect(midtransGrossAmount(100.5, 'IDR')).toBe(101)
  })
  it('multiplies by 100 for USD', () => {
    expect(midtransGrossAmount(10.5, 'USD')).toBe(1050)
  })
  it('rounds for JPY', () => {
    expect(midtransGrossAmount(1234.7, 'JPY')).toBe(1235)
  })
})

describe('midtransAmountToInternal', () => {
  it('parses IDR as whole number', () => {
    expect(midtransAmountToInternal('100000', 'IDR')).toEqual({ amount: 100000, currency: 'IDR' })
  })
  it('divides USD by 100', () => {
    expect(midtransAmountToInternal('1050', 'USD')).toEqual({ amount: 10.5, currency: 'USD' })
  })
})
