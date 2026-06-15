import { generateId, nowIso } from './finance-helpers'
import type { FinanceStore } from './finance-types'

export function createFinanceStore(): FinanceStore {
  return {
    transactions: new Map(),
    invoices: new Map(),
    payouts: new Map(),
    taxRates: new Map(),
    refunds: new Map(),
    ledger: new Map(),
    transactionSequence: 0,
    invoiceSequence: 0,
    payoutSequence: 0,
    refundSequence: 0,
    ledgerSequence: 0,
    events: [],
  }
}

export function getOrCreateFinanceStore(): FinanceStore {
  const g = globalThis as { __financeStore__?: FinanceStore }
  if (!g.__financeStore__) g.__financeStore__ = createFinanceStore()
  return g.__financeStore__
}

export function getFinanceStore(): FinanceStore { return getOrCreateFinanceStore() }
export function setFinanceStore(store: FinanceStore): void { (globalThis as { __financeStore__?: FinanceStore }).__financeStore__ = store }
export function resetFinanceStore(): void { (globalThis as { __financeStore__?: FinanceStore }).__financeStore__ = createFinanceStore() }
void generateId; void nowIso
