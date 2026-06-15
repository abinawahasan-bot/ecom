import { FINANCE_CONFIG } from './finance-config'
import { FinanceConflictError, FinanceNotFoundError, FinanceValidationError } from './finance-errors'
import type { CardBrand, Currency, FinanceStore, InvoiceStatus, Money, PayoutStatus, TaxType, Transaction, TransactionStatus, TransactionType } from './finance-types'

let counter = 0
export function generateId(prefix: string): string { counter += 1; return `${prefix}_${Date.now().toString(36)}${counter.toString(36).padStart(2, '0')}` }
export function nowIso(): string { return new Date().toISOString() }

export function isValidCurrency(c: string): c is Currency { return (FINANCE_CONFIG.currencies as string[]).includes(c) }
export function isValidStatus(s: string): s is TransactionStatus { return (FINANCE_CONFIG.transactionStatuses as string[]).includes(s) }
export function isValidType(t: string): t is TransactionType { return (FINANCE_CONFIG.transactionTypes as string[]).includes(t) }
export function isValidCardBrand(b: string): b is CardBrand { return (FINANCE_CONFIG.cardBrands as string[]).includes(b) }
export function isValidInvoiceStatus(s: string): s is InvoiceStatus { return (FINANCE_CONFIG.invoiceStatuses as string[]).includes(s) }
export function isValidPayoutStatus(s: string): s is PayoutStatus { return (FINANCE_CONFIG.payoutStatuses as string[]).includes(s) }
export function isValidTaxType(t: string): t is TaxType { return (FINANCE_CONFIG.taxTypes as string[]).includes(t) }

export function assertFound<T>(value: T | undefined, resource: string, id: string): T {
  if (value === undefined) throw new FinanceNotFoundError(resource, id)
  return value
}

export function assertUnique<T>(items: T[], predicate: (item: T) => boolean, message: string): void {
  for (const i of items) { if (predicate(i)) throw new FinanceConflictError(message) }
}

export function validateMoney(m: Money, field: string = 'amount'): void {
  if (!m || typeof m !== 'object') throw new FinanceValidationError('Money is required', field)
  if (typeof m.amount !== 'number' || isNaN(m.amount)) throw new FinanceValidationError('Amount must be a number', field)
  if (!isValidCurrency(m.currency)) throw new FinanceValidationError('Invalid currency', field)
  if (m.amount < 0) throw new FinanceValidationError('Amount cannot be negative', field)
}

export function isTransactionStatusTransitionAllowed(from: TransactionStatus, to: TransactionStatus): boolean {
  const transitions: Record<TransactionStatus, TransactionStatus[]> = {
    pending: ['authorized', 'failed', 'voided'],
    authorized: ['captured', 'voided', 'failed'],
    captured: ['settled', 'refunded', 'partially_refunded', 'disputed', 'chargeback'],
    settled: ['refunded', 'partially_refunded', 'disputed', 'chargeback'],
    partially_refunded: ['refunded', 'disputed'],
    refunded: ['disputed', 'chargeback'],
    voided: [],
    failed: ['pending'],
    disputed: ['refunded', 'chargeback'],
    chargeback: [],
  }
  return transitions[from]?.includes(to) ?? false
}

export function isInvoiceStatusTransitionAllowed(from: InvoiceStatus, to: InvoiceStatus): boolean {
  const transitions: Record<InvoiceStatus, InvoiceStatus[]> = {
    draft: ['open', 'void'],
    open: ['paid', 'partially_paid', 'overdue', 'void', 'uncollectible'],
    partially_paid: ['paid', 'overdue', 'uncollectible', 'void'],
    paid: ['void'],
    overdue: ['paid', 'partially_paid', 'uncollectible', 'written_off', 'void'],
    void: [],
    uncollectible: ['written_off'],
    written_off: [],
  }
  return transitions[from]?.includes(to) ?? false
}

export function isPayoutStatusTransitionAllowed(from: PayoutStatus, to: PayoutStatus): boolean {
  const transitions: Record<PayoutStatus, PayoutStatus[]> = {
    pending: ['in_transit', 'cancelled', 'failed'],
    in_transit: ['paid', 'failed', 'returned'],
    paid: [],
    failed: ['pending'],
    returned: ['pending'],
    cancelled: [],
  }
  return transitions[from]?.includes(to) ?? false
}

export function appendEvent(store: FinanceStore, type: string, data: Record<string, string | number | boolean | null>): void {
  store.events.push({ id: generateId('evt'), type, occurredAt: nowIso(), data })
}

export function getTransaction(store: FinanceStore, id: string): Transaction | undefined { return store.transactions.get(id) }
export function getInvoice(store: FinanceStore, id: string) { return store.invoices.get(id) }
export function getPayout(store: FinanceStore, id: string) { return store.payouts.get(id) }
export function getTaxRate(store: FinanceStore, id: string) { return store.taxRates.get(id) }
export function listAllTransactions(store: FinanceStore): Transaction[] { return Array.from(store.transactions.values()) }
export function listAllInvoices(store: FinanceStore) { return Array.from(store.invoices.values()) }
export function listAllPayouts(store: FinanceStore) { return Array.from(store.payouts.values()) }
export function listAllTaxRates(store: FinanceStore) { return Array.from(store.taxRates.values()) }
export function listAllRefunds(store: FinanceStore) { return Array.from(store.refunds.values()) }
export function listAllLedger(store: FinanceStore) { return Array.from(store.ledger.values()) }
export function listActiveTaxRates(store: FinanceStore) { return listAllTaxRates(store).filter((t) => t.isActive) }
