import { describe, expect, it } from 'vitest'
import { createFinanceClientStore, financeClient, listInvoiceViews, listPayoutViews, listTaxRateViews, listTransactionViews, getFinanceStatsView } from './finance-client-store'
import { createInvoice, createPayout, createTaxRate, createTransaction } from '@/lib/finance/finance-service'

describe('finance client store', () => {
  it('starts empty', () => {
    const c = createFinanceClientStore()
    expect(c.getState().query).toBe('')
  })
  it('listTransactionViews empty', () => {
    const c = createFinanceClientStore()
    expect(listTransactionViews(c).length).toBe(0)
  })
  it('create transaction', () => {
    const c = createFinanceClientStore()
    const t = createTransaction(c.store, { type: 'sale', amount: { amount: 100, currency: 'USD', amountInBaseCurrency: 100, exchangeRate: 1 }, customerId: 'c1', paymentMethod: { type: 'card' }, processor: 'stripe', description: 'x' })
    expect(listTransactionViews(c).find((x) => x.id === t.id)).toBeTruthy()
  })
  it('create invoice', () => {
    const c = createFinanceClientStore()
    createInvoice(c.store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: { amount: 10, currency: 'USD', amountInBaseCurrency: 10, exchangeRate: 1 }, taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    expect(listInvoiceViews(c).length).toBe(1)
  })
  it('create payout', () => {
    const c = createFinanceClientStore()
    const p = createPayout(c.store, { amount: { amount: 100, currency: 'USD', amountInBaseCurrency: 100, exchangeRate: 1 }, bankAccount: { bankName: 'B', accountLast4: '1', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })
    expect(listPayoutViews(c).find((x) => x.id === p.id)).toBeTruthy()
  })
  it('create tax rate', () => {
    const c = createFinanceClientStore()
    const t = createTaxRate(c.store, { code: 'VAT', name: 'VAT', type: 'vat', rate: 20, countryCode: 'GB', description: '', isActive: true, isInclusive: true })
    expect(listTaxRateViews(c).find((x) => x.id === t.id)).toBeTruthy()
  })
  it('stats view', () => {
    const c = createFinanceClientStore()
    const s = getFinanceStatsView(c)
    expect(s.totalTransactions).toBe(0)
  })
  it('singleton', () => {
    expect(financeClient).toBeTruthy()
  })
  it('reset', () => {
    const c = createFinanceClientStore()
    c.getState().setQuery('x')
    c.getState().reset()
    expect(c.getState().query).toBe('')
  })
  it('dialogs', () => {
    const c = createFinanceClientStore()
    c.getState().openCreateTransaction()
    expect(c.getState().isCreateTransactionOpen).toBe(true)
  })
  it('filter transactions', () => {
    const c = createFinanceClientStore()
    createTransaction(c.store, { type: 'sale', amount: { amount: 100, currency: 'USD', amountInBaseCurrency: 100, exchangeRate: 1 }, customerId: 'c1', paymentMethod: { type: 'card' }, processor: 'stripe', description: 'foo' })
    c.getState().setQuery('foo')
    expect(listTransactionViews(c).length).toBe(1)
    c.getState().setStatusFilter('failed')
    expect(listTransactionViews(c).length).toBe(0)
  })
})
