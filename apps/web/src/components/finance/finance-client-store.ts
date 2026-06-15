'use client'
import { create } from 'zustand'
import { createFinanceStore, listAllTransactions, listAllInvoices, listAllPayouts, listAllTaxRates, getFinanceStats } from '@/lib/finance/finance-service'
import type { FinanceStats, FinanceStore, Invoice, Payout, TaxRate, Transaction } from '@/lib/finance/finance-types'

export interface TransactionView {
  id: string
  transactionNumber: string
  type: string
  status: string
  amountText: string
  feeText: string
  customerId: string
  paymentMethodType: string
  paymentMethodDetail: string
  processor: string
  description: string
  riskScore: number
  createdAt: string
}

export interface InvoiceView {
  id: string
  invoiceNumber: string
  status: string
  customerName: string
  customerEmail: string
  totalText: string
  amountDueText: string
  issueDate: string
  dueDate: string
  lineCount: number
}

export interface PayoutView {
  id: string
  payoutNumber: string
  status: string
  amountText: string
  method: string
  bankName: string
  accountLast4: string
  arrivalDate: string
  periodStart: string
  periodEnd: string
  transactionCount: number
}

export interface TaxRateView {
  id: string
  code: string
  name: string
  type: string
  rate: number
  countryCode: string
  region: string
  isActive: boolean
  isInclusive: boolean
  description: string
}

export interface FinanceState {
  query: string
  statusFilter: string
  typeFilter: string
  selectedTransactionId: string | null
  selectedInvoiceId: string | null
  selectedPayoutId: string | null
  selectedTaxRateId: string | null
  isCreateTransactionOpen: boolean
  isCreateInvoiceOpen: boolean
  isCreatePayoutOpen: boolean
  isCreateTaxRateOpen: boolean
}

export interface FinanceActions {
  setQuery: (q: string) => void
  setStatusFilter: (s: string) => void
  setTypeFilter: (t: string) => void
  selectTransaction: (id: string | null) => void
  selectInvoice: (id: string | null) => void
  selectPayout: (id: string | null) => void
  selectTaxRate: (id: string | null) => void
  openCreateTransaction: () => void
  closeCreateTransaction: () => void
  openCreateInvoice: () => void
  closeCreateInvoice: () => void
  openCreatePayout: () => void
  closeCreatePayout: () => void
  openCreateTaxRate: () => void
  closeCreateTaxRate: () => void
  reset: () => void
}

export type FinanceStoreShape = FinanceStore & { _txView: Map<string, TransactionView>; _invView: Map<string, InvoiceView>; _payView: Map<string, PayoutView>; _taxView: Map<string, TaxRateView> }

function toTxView(t: Transaction): TransactionView {
  const detail = t.paymentMethod.brand ? `${t.paymentMethod.brand.toUpperCase()} ····${t.paymentMethod.last4 ?? ''}` : t.paymentMethod.type
  return { id: t.id, transactionNumber: t.transactionNumber, type: t.type, status: t.status, amountText: `${t.amount.amount.toFixed(2)} ${t.amount.currency}`, feeText: `${t.fee.amount.toFixed(2)} ${t.fee.currency}`, customerId: t.customerId, paymentMethodType: t.paymentMethod.type, paymentMethodDetail: detail, processor: t.processor, description: t.description, riskScore: t.riskScore, createdAt: t.createdAt }
}

function toInvView(i: Invoice): InvoiceView {
  return { id: i.id, invoiceNumber: i.invoiceNumber, status: i.status, customerName: i.customerName, customerEmail: i.customerEmail, totalText: `${i.grandTotal.amount.toFixed(2)} ${i.grandTotal.currency}`, amountDueText: `${i.amountDue.amount.toFixed(2)} ${i.amountDue.currency}`, issueDate: i.issueDate, dueDate: i.dueDate, lineCount: i.lines.length }
}

function toPayView(p: Payout): PayoutView {
  return { id: p.id, payoutNumber: p.payoutNumber, status: p.status, amountText: `${p.amount.amount.toFixed(2)} ${p.amount.currency}`, method: p.method.toUpperCase(), bankName: p.bankAccount.bankName, accountLast4: p.bankAccount.accountLast4, arrivalDate: p.arrivalDate, periodStart: p.periodStart, periodEnd: p.periodEnd, transactionCount: p.transactionIds.length }
}

function toTaxView(t: TaxRate): TaxRateView {
  return { id: t.id, code: t.code, name: t.name, type: t.type, rate: t.rate, countryCode: t.countryCode, region: t.region ?? '', isActive: t.isActive, isInclusive: t.isInclusive, description: t.description }
}

function rebuildViews(store: FinanceStoreShape): void {
  store._txView.clear()
  store._invView.clear()
  store._payView.clear()
  store._taxView.clear()
  for (const t of store.transactions.values()) store._txView.set(t.id, toTxView(t))
  for (const i of store.invoices.values()) store._invView.set(i.id, toInvView(i))
  for (const p of store.payouts.values()) store._payView.set(p.id, toPayView(p))
  for (const t of store.taxRates.values()) store._taxView.set(t.id, toTaxView(t))
}

export interface FinanceClientStore {
  getState: () => FinanceState & FinanceActions
  setState: (partial: Partial<FinanceState>) => void
  subscribe: (listener: (s: FinanceState & FinanceActions, prev: FinanceState & FinanceActions) => void) => () => void
  store: FinanceStoreShape
}

export const createFinanceClientStore = (): FinanceClientStore => {
  const z = create<FinanceState & FinanceActions>((set) => ({
    query: '',
    statusFilter: 'all',
    typeFilter: 'all',
    selectedTransactionId: null,
    selectedInvoiceId: null,
    selectedPayoutId: null,
    selectedTaxRateId: null,
    isCreateTransactionOpen: false,
    isCreateInvoiceOpen: false,
    isCreatePayoutOpen: false,
    isCreateTaxRateOpen: false,
    setQuery: (query) => set({ query }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setTypeFilter: (typeFilter) => set({ typeFilter }),
    selectTransaction: (selectedTransactionId) => set({ selectedTransactionId }),
    selectInvoice: (selectedInvoiceId) => set({ selectedInvoiceId }),
    selectPayout: (selectedPayoutId) => set({ selectedPayoutId }),
    selectTaxRate: (selectedTaxRateId) => set({ selectedTaxRateId }),
    openCreateTransaction: () => set({ isCreateTransactionOpen: true }),
    closeCreateTransaction: () => set({ isCreateTransactionOpen: false }),
    openCreateInvoice: () => set({ isCreateInvoiceOpen: true }),
    closeCreateInvoice: () => set({ isCreateInvoiceOpen: false }),
    openCreatePayout: () => set({ isCreatePayoutOpen: true }),
    closeCreatePayout: () => set({ isCreatePayoutOpen: false }),
    openCreateTaxRate: () => set({ isCreateTaxRateOpen: true }),
    closeCreateTaxRate: () => set({ isCreateTaxRateOpen: false }),
    reset: () => set({ query: '', statusFilter: 'all', typeFilter: 'all', selectedTransactionId: null, selectedInvoiceId: null, selectedPayoutId: null, selectedTaxRateId: null, isCreateTransactionOpen: false, isCreateInvoiceOpen: false, isCreatePayoutOpen: false, isCreateTaxRateOpen: false }),
  }))
  const store: FinanceStoreShape = { ...createFinanceStore(), _txView: new Map(), _invView: new Map(), _payView: new Map(), _taxView: new Map() }
  return { getState: () => z.getState(), setState: (p) => z.setState(p as never), subscribe: (l) => z.subscribe(l as never), store }
}

export const financeClient = createFinanceClientStore()

export function listTransactionViews(client: FinanceClientStore): TransactionView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._txView.values())
  if (s.statusFilter !== 'all') items = items.filter((t) => t.status === s.statusFilter)
  if (s.typeFilter !== 'all') items = items.filter((t) => t.type === s.typeFilter)
  if (s.query) {
    const q = s.query.toLowerCase()
    items = items.filter((t) => t.transactionNumber.toLowerCase().includes(q) || t.description.toLowerCase().includes(q) || t.customerId.toLowerCase().includes(q))
  }
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listInvoiceViews(client: FinanceClientStore): InvoiceView[] {
  rebuildViews(client.store)
  return Array.from(client.store._invView.values()).sort((a, b) => b.issueDate.localeCompare(a.issueDate))
}

export function listPayoutViews(client: FinanceClientStore): PayoutView[] {
  rebuildViews(client.store)
  return Array.from(client.store._payView.values()).sort((a, b) => b.arrivalDate.localeCompare(a.arrivalDate))
}

export function listTaxRateViews(client: FinanceClientStore): TaxRateView[] {
  rebuildViews(client.store)
  return Array.from(client.store._taxView.values()).sort((a, b) => a.code.localeCompare(b.code))
}

export function getFinanceStatsView(client: FinanceClientStore): FinanceStats {
  return getFinanceStats(client.store)
}

export { listAllTransactions, listAllInvoices, listAllPayouts, listAllTaxRates }
