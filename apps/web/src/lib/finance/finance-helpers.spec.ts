import { describe, expect, it } from 'vitest'
import { appendEvent, generateId, isInvoiceStatusTransitionAllowed, isPayoutStatusTransitionAllowed, isTransactionStatusTransitionAllowed, isValidCardBrand, isValidCurrency, isValidInvoiceStatus, isValidPayoutStatus, isValidStatus, isValidTaxType, isValidType, nowIso, validateMoney } from './finance-helpers'
import { createFinanceStore } from './finance-store'
import { FinanceValidationError } from './finance-errors'

describe('generateId', () => {
  it('returns unique', () => { expect(generateId('x')).not.toBe(generateId('x')) })
  it('uses prefix', () => { expect(generateId('foo').startsWith('foo_')).toBe(true) })
})

describe('nowIso', () => {
  it('returns ISO', () => { expect(nowIso()).toMatch(/T/) })
})

describe('validators', () => {
  it('isValidCurrency', () => { expect(isValidCurrency('USD')).toBe(true); expect(isValidCurrency('XYZ')).toBe(false) })
  it('isValidStatus', () => { expect(isValidStatus('pending')).toBe(true); expect(isValidStatus('foo')).toBe(false) })
  it('isValidType', () => { expect(isValidType('sale')).toBe(true); expect(isValidType('foo')).toBe(false) })
  it('isValidCardBrand', () => { expect(isValidCardBrand('visa')).toBe(true); expect(isValidCardBrand('xyz')).toBe(false) })
  it('isValidInvoiceStatus', () => { expect(isValidInvoiceStatus('paid')).toBe(true); expect(isValidInvoiceStatus('xyz')).toBe(false) })
  it('isValidPayoutStatus', () => { expect(isValidPayoutStatus('paid')).toBe(true); expect(isValidPayoutStatus('xyz')).toBe(false) })
  it('isValidTaxType', () => { expect(isValidTaxType('vat')).toBe(true); expect(isValidTaxType('xyz')).toBe(false) })
})

describe('validateMoney', () => {
  it('valid', () => { expect(() => validateMoney({ amount: 100, currency: 'USD', amountInBaseCurrency: 100, exchangeRate: 1 })).not.toThrow() })
  it('negative', () => { expect(() => validateMoney({ amount: -1, currency: 'USD', amountInBaseCurrency: -1, exchangeRate: 1 })).toThrow(FinanceValidationError) })
  it('bad currency', () => { expect(() => validateMoney({ amount: 1, currency: 'XYZ' as unknown as 'USD', amountInBaseCurrency: 1, exchangeRate: 1 })).toThrow() })
  it('nan', () => { expect(() => validateMoney({ amount: NaN, currency: 'USD', amountInBaseCurrency: 0, exchangeRate: 1 })).toThrow() })
})

describe('transitions', () => {
  it('transaction pending to captured', () => { expect(isTransactionStatusTransitionAllowed('pending', 'captured')).toBe(false) })
  it('transaction pending to authorized', () => { expect(isTransactionStatusTransitionAllowed('pending', 'authorized')).toBe(true) })
  it('transaction captured to settled', () => { expect(isTransactionStatusTransitionAllowed('captured', 'settled')).toBe(true) })
  it('transaction voided no transition', () => { expect(isTransactionStatusTransitionAllowed('voided', 'refunded')).toBe(false) })
  it('invoice draft to open', () => { expect(isInvoiceStatusTransitionAllowed('draft', 'open')).toBe(true) })
  it('invoice paid to void', () => { expect(isInvoiceStatusTransitionAllowed('paid', 'void')).toBe(true) })
  it('invoice paid to open', () => { expect(isInvoiceStatusTransitionAllowed('paid', 'open')).toBe(false) })
  it('payout pending to in_transit', () => { expect(isPayoutStatusTransitionAllowed('pending', 'in_transit')).toBe(true) })
  it('payout paid no transition', () => { expect(isPayoutStatusTransitionAllowed('paid', 'pending')).toBe(false) })
})

describe('appendEvent', () => {
  it('appends', () => {
    const s = createFinanceStore()
    appendEvent(s, 'test', { a: 1 })
    expect(s.events.length).toBe(1)
  })
})
