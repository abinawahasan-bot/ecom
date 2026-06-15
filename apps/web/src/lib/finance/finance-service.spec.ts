import { beforeEach, describe, expect, it } from 'vitest'
import { createFinanceStore } from './finance-store'
import { captureTransaction, createInvoice, createPayout, createRefund, createTaxRate, createTransaction, deleteTaxRate, failTransaction, getFinanceStats, listAllInvoices, listAllPayouts, listAllTaxRates, listAllTransactions, payInvoice, postLedgerEntry, processRefund, setTransactionRiskScore, settleTransaction, transitionInvoice, transitionPayout, transitionTransaction, updateTaxRate, voidTransaction } from './finance-service'
import { FinanceNotFoundError, FinanceStateError, FinanceValidationError } from './finance-errors'

let store: ReturnType<typeof createFinanceStore>
const money = (amount: number, currency: 'USD' = 'USD') => ({ amount, currency, amountInBaseCurrency: amount, exchangeRate: 1 })
const paymentMethod = { type: 'card' as const, brand: 'visa' as const, last4: '1234', expiryMonth: 12, expiryYear: 2025, holderName: 'John Doe' }

beforeEach(() => { store = createFinanceStore() })

describe('createTransaction', () => {
  it('creates', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    expect(t.id).toBeTruthy()
    expect(t.status).toBe('pending')
  })
  it('invalid type', () => { expect(() => createTransaction(store, { type: 'foo' as 'sale', amount: money(1), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'x' })).toThrow(FinanceValidationError) })
  it('invalid amount', () => { expect(() => createTransaction(store, { type: 'sale', amount: { amount: -1, currency: 'USD', amountInBaseCurrency: -1, exchangeRate: 1 }, customerId: 'c1', paymentMethod, processor: 'stripe', description: 'x' })).toThrow(FinanceValidationError) })
  it('no customer', () => { expect(() => createTransaction(store, { type: 'sale', amount: money(1), customerId: '', paymentMethod, processor: 'stripe', description: 'x' })).toThrow(FinanceValidationError) })
  it('no description', () => { expect(() => createTransaction(store, { type: 'sale', amount: money(1), customerId: 'c1', paymentMethod, processor: 'stripe', description: '' })).toThrow(FinanceValidationError) })
  it('bad processor', () => { expect(() => createTransaction(store, { type: 'sale', amount: money(1), customerId: 'c1', paymentMethod, processor: 'foo' as 'stripe', description: 'x' })).toThrow(FinanceValidationError) })
})

describe('transaction lifecycle', () => {
  it('full lifecycle', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    transitionTransaction(store, t.id, 'authorized')
    captureTransaction(store, t.id)
    settleTransaction(store, t.id)
    expect(store.transactions.get(t.id)?.status).toBe('settled')
  })
  it('invalid transition', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    expect(() => transitionTransaction(store, t.id, 'refunded')).toThrow(FinanceStateError)
  })
  it('void', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    voidTransaction(store, t.id)
    expect(store.transactions.get(t.id)?.status).toBe('voided')
  })
  it('fail', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    failTransaction(store, t.id, 'card declined')
    expect(store.transactions.get(t.id)?.failureReason).toBe('card declined')
  })
  it('risk score', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    setTransactionRiskScore(store, t.id, 50)
    expect(store.transactions.get(t.id)?.riskScore).toBe(50)
    expect(() => setTransactionRiskScore(store, t.id, 200)).toThrow(FinanceValidationError)
  })
  it('not found', () => { expect(() => transitionTransaction(store, 'x', 'pending')).toThrow(FinanceNotFoundError) })
  it('invalid status', () => { const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'x' }); expect(() => transitionTransaction(store, t.id, 'foo' as 'pending')).toThrow() })
})

describe('createInvoice', () => {
  it('creates with computed totals', () => {
    const inv = createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'Item', quantity: 2, unitPrice: money(50), taxRate: 10, productId: 'p1', skuId: 's1' }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: 'Net 30' })
    expect(inv.subtotal.amount).toBe(100)
    expect(inv.taxTotal.amount).toBe(10)
    expect(inv.grandTotal.amount).toBe(110)
  })
  it('no lines', () => { expect(() => createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })).toThrow(FinanceValidationError) })
  it('no customer', () => { expect(() => createInvoice(store, { customerId: '', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(10), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })).toThrow() })
  it('no issue date', () => { expect(() => createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(10), taxRate: 0 }], issueDate: '', dueDate: '2024-01-31', notes: '', terms: '' })).toThrow() })
  it('too many lines', () => { expect(() => createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: new Array(200).fill({ description: 'I', quantity: 1, unitPrice: money(10), taxRate: 0 }), issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })).toThrow(FinanceValidationError) })
})

describe('invoice transitions', () => {
  it('draft to open to paid', () => {
    const inv = createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(100), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    transitionInvoice(store, inv.id, 'open')
    payInvoice(store, inv.id, money(100))
    expect(store.invoices.get(inv.id)?.status).toBe('paid')
  })
  it('partial payment', () => {
    const inv = createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(100), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    transitionInvoice(store, inv.id, 'open')
    payInvoice(store, inv.id, money(50))
    expect(store.invoices.get(inv.id)?.status).toBe('partially_paid')
  })
  it('overpayment throws', () => {
    const inv = createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(100), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    transitionInvoice(store, inv.id, 'open')
    expect(() => payInvoice(store, inv.id, money(200))).toThrow(FinanceValidationError)
  })
  it('invalid transition', () => {
    const inv = createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(100), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    expect(() => transitionInvoice(store, inv.id, 'paid')).toThrow(FinanceStateError)
  })
})

describe('createPayout', () => {
  it('creates', () => {
    const p = createPayout(store, { amount: money(1000), bankAccount: { bankName: 'B', accountLast4: '1234', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })
    expect(p.status).toBe('pending')
  })
  it('exceeds max', () => {
    expect(() => createPayout(store, { amount: money(99_999_999), bankAccount: { bankName: 'B', accountLast4: '1', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })).toThrow(FinanceValidationError)
  })
  it('transition', () => {
    const p = createPayout(store, { amount: money(1000), bankAccount: { bankName: 'B', accountLast4: '1234', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })
    transitionPayout(store, p.id, 'in_transit')
    transitionPayout(store, p.id, 'paid')
    expect(store.payouts.get(p.id)?.status).toBe('paid')
  })
  it('invalid transition', () => {
    const p = createPayout(store, { amount: money(1000), bankAccount: { bankName: 'B', accountLast4: '1234', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })
    expect(() => transitionPayout(store, p.id, 'paid')).toThrow(FinanceStateError)
  })
})

describe('createTaxRate', () => {
  it('creates', () => {
    const t = createTaxRate(store, { code: 'VAT20', name: 'VAT 20%', type: 'vat', rate: 20, countryCode: 'GB', description: 'UK VAT', isActive: true, isInclusive: true })
    expect(t.code).toBe('VAT20')
  })
  it('duplicate code', () => {
    createTaxRate(store, { code: 'VAT20', name: 'VAT', type: 'vat', rate: 20, countryCode: 'GB', description: '', isActive: true, isInclusive: true })
    expect(() => createTaxRate(store, { code: 'VAT20', name: 'VAT', type: 'vat', rate: 20, countryCode: 'GB', description: '', isActive: true, isInclusive: true })).toThrow()
  })
  it('rate out of range', () => {
    expect(() => createTaxRate(store, { code: 'X', name: 'X', type: 'vat', rate: 200, countryCode: 'GB', description: '', isActive: true, isInclusive: true })).toThrow(FinanceValidationError)
  })
  it('update', () => {
    const t = createTaxRate(store, { code: 'VAT20', name: 'VAT', type: 'vat', rate: 20, countryCode: 'GB', description: '', isActive: true, isInclusive: true })
    const u = updateTaxRate(store, t.id, { rate: 17.5 })
    expect(u.rate).toBe(17.5)
  })
  it('delete', () => {
    const t = createTaxRate(store, { code: 'VAT20', name: 'VAT', type: 'vat', rate: 20, countryCode: 'GB', description: '', isActive: true, isInclusive: true })
    deleteTaxRate(store, t.id)
    expect(listAllTaxRates(store).length).toBe(0)
  })
})

describe('refunds', () => {
  it('creates and processes full', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    transitionTransaction(store, t.id, 'authorized')
    captureTransaction(store, t.id)
    settleTransaction(store, t.id)
    const r = createRefund(store, t.id, money(100), 'customer_request', 'u1', 'no reason')
    processRefund(store, r.id, 'u2')
    expect(store.refunds.get(r.id)?.status).toBe('succeeded')
    expect(store.transactions.get(t.id)?.status).toBe('refunded')
  })
  it('partial refund', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    transitionTransaction(store, t.id, 'authorized')
    captureTransaction(store, t.id)
    settleTransaction(store, t.id)
    const r = createRefund(store, t.id, money(50), 'customer_request', 'u1', '')
    processRefund(store, r.id, 'u2')
    expect(store.transactions.get(t.id)?.status).toBe('partially_refunded')
  })
  it('refund exceeds amount', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    expect(() => createRefund(store, t.id, money(200), 'customer_request', 'u1', '')).toThrow(FinanceValidationError)
  })
  it('cannot refund voided', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    voidTransaction(store, t.id)
    expect(() => createRefund(store, t.id, money(50), 'customer_request', 'u1', '')).toThrow(FinanceStateError)
  })
  it('cannot refund failed', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    failTransaction(store, t.id, 'declined')
    expect(() => createRefund(store, t.id, money(50), 'customer_request', 'u1', '')).toThrow(FinanceStateError)
  })
  it('not found transaction', () => { expect(() => createRefund(store, 'x', money(10), 'customer_request', 'u1', '')).toThrow(FinanceNotFoundError) })
  it('cannot process already processed', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    transitionTransaction(store, t.id, 'authorized')
    captureTransaction(store, t.id)
    settleTransaction(store, t.id)
    const r = createRefund(store, t.id, money(50), 'customer_request', 'u1', '')
    processRefund(store, r.id, 'u2')
    expect(() => processRefund(store, r.id, 'u3')).toThrow(FinanceStateError)
  })
})

describe('ledger', () => {
  it('posts', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    const e = postLedgerEntry(store, '1000', 'Cash', 'asset', money(100), money(0), t.id, 'sale', '2024-01')
    expect(e.id).toBeTruthy()
  })
  it('invalid debit', () => { expect(() => postLedgerEntry(store, '1', 'X', 'asset', { amount: -1, currency: 'USD', amountInBaseCurrency: -1, exchangeRate: 1 }, money(0), 'tx', 'x', '2024')).toThrow(FinanceValidationError) })
})

describe('stats', () => {
  it('empty', () => {
    const s = getFinanceStats(store)
    expect(s.totalTransactions).toBe(0)
  })
  it('populated', () => {
    const t = createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    transitionTransaction(store, t.id, 'authorized')
    captureTransaction(store, t.id)
    settleTransaction(store, t.id)
    const s = getFinanceStats(store)
    expect(s.totalTransactions).toBe(1)
    expect(s.totalRevenue).toBe(100)
  })
})

describe('listings', () => {
  it('listAllTransactions', () => {
    createTransaction(store, { type: 'sale', amount: money(100), customerId: 'c1', paymentMethod, processor: 'stripe', description: 'sale' })
    expect(listAllTransactions(store).length).toBe(1)
  })
  it('listAllInvoices', () => {
    createInvoice(store, { customerId: 'c1', customerName: 'C', customerEmail: 'a@b.co', billingAddress: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, lines: [{ description: 'I', quantity: 1, unitPrice: money(100), taxRate: 0 }], issueDate: '2024-01-01', dueDate: '2024-01-31', notes: '', terms: '' })
    expect(listAllInvoices(store).length).toBe(1)
  })
  it('listAllPayouts', () => {
    createPayout(store, { amount: money(1000), bankAccount: { bankName: 'B', accountLast4: '1234', routingNumber: 'r', accountHolderName: 'H', accountType: 'checking' }, method: 'ach', periodStart: '2024-01-01', periodEnd: '2024-01-31', transactionIds: [], arrivalDate: '2024-02-01' })
    expect(listAllPayouts(store).length).toBe(1)
  })
})
