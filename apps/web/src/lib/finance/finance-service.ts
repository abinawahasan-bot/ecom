import { FINANCE_CONFIG } from './finance-config'
import { FinanceStateError, FinanceValidationError } from './finance-errors'
import { appendEvent, assertFound, assertUnique, generateId, getInvoice, getPayout, getTaxRate, getTransaction, isInvoiceStatusTransitionAllowed, isPayoutStatusTransitionAllowed, isTransactionStatusTransitionAllowed, isValidCurrency, isValidInvoiceStatus, isValidPayoutStatus, isValidStatus, isValidTaxType, isValidType, listActiveTaxRates, listAllInvoices, listAllLedger, listAllPayouts, listAllRefunds, listAllTaxRates, listAllTransactions, nowIso, validateMoney } from './finance-helpers'
import { createFinanceStore } from './finance-store'
import type { CreateInvoiceInput, CreatePayoutInput, CreateTaxRateInput, CreateTransactionInput, FinanceStats, FinanceStore, Invoice, InvoiceLine, InvoiceStatus, LedgerEntry, Money, Payout, PayoutStatus, Refund, TaxRate, Transaction, TransactionStatus, UpdateTaxRateInput } from './finance-types'

export { createFinanceStore }

function zeroMoney(currency: Transaction['amount']['currency']): Money { return { amount: 0, currency, amountInBaseCurrency: 0, exchangeRate: 1 } }

export function createTransaction(store: FinanceStore, input: CreateTransactionInput): Transaction {
  if (!isValidType(input.type)) throw new FinanceValidationError(`Invalid transaction type: ${input.type}`, 'type')
  validateMoney(input.amount, 'amount')
  if (!input.customerId) throw new FinanceValidationError('Customer ID is required', 'customerId')
  if (!input.paymentMethod) throw new FinanceValidationError('Payment method is required', 'paymentMethod')
  if (!(FINANCE_CONFIG.processors as string[]).includes(input.processor)) throw new FinanceValidationError(`Invalid processor: ${input.processor}`, 'processor')
  if (!input.description || input.description.trim().length === 0) throw new FinanceValidationError('Description is required', 'description')
  store.transactionSequence += 1
  const fee: Money = { amount: 0, currency: input.amount.currency, amountInBaseCurrency: 0, exchangeRate: input.amount.exchangeRate }
  const net: Money = { amount: input.amount.amount, currency: input.amount.currency, amountInBaseCurrency: input.amount.amountInBaseCurrency, exchangeRate: input.amount.exchangeRate }
  const now = nowIso()
  const t: Transaction = {
    id: generateId('txn'),
    transactionNumber: `TXN-${String(store.transactionSequence).padStart(6, '0')}`,
    type: input.type,
    status: 'pending',
    amount: { ...input.amount },
    fee,
    net,
    customerId: input.customerId,
    paymentMethod: { ...input.paymentMethod },
    processor: input.processor,
    description: input.description,
    metadata: input.metadata ? { ...input.metadata } : {},
    riskScore: 0,
    createdAt: now,
    updatedAt: now,
    ...(input.orderId ? { orderId: input.orderId } : {}),
  }
  store.transactions.set(t.id, t)
  appendEvent(store, 'finance.transaction_created', { id: t.id, number: t.transactionNumber, type: t.type, amount: t.amount.amount })
  return t
}

export function transitionTransaction(store: FinanceStore, id: string, to: TransactionStatus): Transaction {
  if (!isValidStatus(to)) throw new FinanceValidationError(`Invalid status: ${to}`, 'status')
  const t = assertFound(getTransaction(store, id), 'Transaction', id) as Transaction
  if (!isTransactionStatusTransitionAllowed(t.status, to)) throw new FinanceStateError(`Cannot transition transaction from '${t.status}' to '${to}'`, 'status')
  t.status = to
  const now = nowIso()
  if (to === 'captured' || to === 'authorized') t.capturedAt = now
  if (to === 'settled') t.settledAt = now
  if (to === 'refunded' || to === 'partially_refunded') t.refundedAt = now
  if (to === 'failed' && !t.failureReason) t.failureReason = 'unknown'
  t.updatedAt = now
  appendEvent(store, 'finance.transaction_status_changed', { id, status: to })
  return t
}

export function captureTransaction(store: FinanceStore, id: string): Transaction { return transitionTransaction(store, id, 'captured') }
export function settleTransaction(store: FinanceStore, id: string): Transaction { return transitionTransaction(store, id, 'settled') }
export function failTransaction(store: FinanceStore, id: string, reason: string): Transaction {
  const t = transitionTransaction(store, id, 'failed')
  t.failureReason = reason
  return t
}
export function voidTransaction(store: FinanceStore, id: string): Transaction { return transitionTransaction(store, id, 'voided') }
export function setTransactionRiskScore(store: FinanceStore, id: string, score: number): Transaction {
  if (score < FINANCE_CONFIG.minRiskScore || score > FINANCE_CONFIG.maxRiskScore) throw new FinanceValidationError('Risk score out of range', 'riskScore')
  const t = assertFound(getTransaction(store, id), 'Transaction', id) as Transaction
  t.riskScore = score
  t.updatedAt = nowIso()
  return t
}

export function createInvoice(store: FinanceStore, input: CreateInvoiceInput): Invoice {
  if (!input.customerId) throw new FinanceValidationError('Customer ID is required', 'customerId')
  if (!input.customerName) throw new FinanceValidationError('Customer name is required', 'customerName')
  if (!input.customerEmail) throw new FinanceValidationError('Customer email is required', 'customerEmail')
  if (!input.billingAddress?.city) throw new FinanceValidationError('Billing address city required', 'billingAddress')
  if (!input.issueDate) throw new FinanceValidationError('Issue date required', 'issueDate')
  if (!input.dueDate) throw new FinanceValidationError('Due date required', 'dueDate')
  if (input.lines.length === 0) throw new FinanceValidationError('At least one line required', 'lines')
  if (input.lines.length > FINANCE_CONFIG.maxInvoiceLines) throw new FinanceValidationError('Too many lines', 'lines')
  store.invoiceSequence += 1
  const currency = input.lines[0]?.unitPrice.currency ?? FINANCE_CONFIG.baseCurrency
  const lines: InvoiceLine[] = input.lines.map((l) => {
    const amount: Money = { amount: l.quantity * l.unitPrice.amount, currency, amountInBaseCurrency: l.quantity * l.unitPrice.amountInBaseCurrency, exchangeRate: l.unitPrice.exchangeRate }
    const taxAmount: Money = { amount: amount.amount * (l.taxRate / 100), currency, amountInBaseCurrency: amount.amountInBaseCurrency * (l.taxRate / 100), exchangeRate: amount.exchangeRate }
    const discount: Money = { ...amount, amount: 0, amountInBaseCurrency: 0 }
    const total: Money = { amount: amount.amount + taxAmount.amount - discount.amount, currency, amountInBaseCurrency: amount.amountInBaseCurrency + taxAmount.amountInBaseCurrency - discount.amountInBaseCurrency, exchangeRate: amount.exchangeRate }
    return {
      id: generateId('inl'),
      description: l.description,
      quantity: l.quantity,
      unitPrice: { ...l.unitPrice },
      amount,
      taxRate: l.taxRate,
      taxAmount,
      discount,
      total,
      ...(l.productId ? { productId: l.productId } : {}),
      ...(l.skuId ? { skuId: l.skuId } : {}),
    }
  })
  const subtotal: Money = { amount: lines.reduce((a, b) => a + b.amount.amount, 0), currency, amountInBaseCurrency: lines.reduce((a, b) => a + b.amount.amountInBaseCurrency, 0), exchangeRate: 1 }
  const taxTotal: Money = { amount: lines.reduce((a, b) => a + b.taxAmount.amount, 0), currency, amountInBaseCurrency: lines.reduce((a, b) => a + b.taxAmount.amountInBaseCurrency, 0), exchangeRate: 1 }
  const shippingTotal: Money = zeroMoney(currency)
  const discountTotal: Money = zeroMoney(currency)
  const grandTotal: Money = { amount: subtotal.amount + taxTotal.amount + shippingTotal.amount - discountTotal.amount, currency, amountInBaseCurrency: subtotal.amountInBaseCurrency + taxTotal.amountInBaseCurrency + shippingTotal.amountInBaseCurrency - discountTotal.amountInBaseCurrency, exchangeRate: 1 }
  const amountPaid: Money = zeroMoney(currency)
  const amountDue: Money = { ...grandTotal }
  const now = nowIso()
  const inv: Invoice = {
    id: generateId('inv'),
    invoiceNumber: `INV-${String(store.invoiceSequence).padStart(6, '0')}`,
    status: 'draft',
    customerId: input.customerId,
    customerName: input.customerName,
    customerEmail: input.customerEmail,
    billingAddress: { ...input.billingAddress },
    lines,
    subtotal,
    taxTotal,
    shippingTotal,
    discountTotal,
    grandTotal,
    amountPaid,
    amountDue,
    issueDate: input.issueDate,
    dueDate: input.dueDate,
    notes: input.notes,
    terms: input.terms,
    createdAt: now,
    updatedAt: now,
    ...(input.poNumber ? { poNumber: input.poNumber } : {}),
  }
  store.invoices.set(inv.id, inv)
  appendEvent(store, 'finance.invoice_created', { id: inv.id, number: inv.invoiceNumber, total: inv.grandTotal.amount })
  return inv
}

export function transitionInvoice(store: FinanceStore, id: string, to: InvoiceStatus): Invoice {
  if (!isValidInvoiceStatus(to)) throw new FinanceValidationError(`Invalid invoice status: ${to}`, 'status')
  const inv = assertFound(getInvoice(store, id), 'Invoice', id) as Invoice
  if (!isInvoiceStatusTransitionAllowed(inv.status, to)) throw new FinanceStateError(`Cannot transition invoice from '${inv.status}' to '${to}'`, 'status')
  inv.status = to
  inv.updatedAt = nowIso()
  if (to === 'paid') inv.paidAt = nowIso()
  if (to === 'void') inv.voidedAt = nowIso()
  appendEvent(store, 'finance.invoice_status_changed', { id, status: to })
  return inv
}

export function payInvoice(store: FinanceStore, id: string, amount: Money): Invoice {
  if (!isValidCurrency(amount.currency)) throw new FinanceValidationError('Invalid currency', 'amount')
  validateMoney(amount, 'amount')
  const inv = assertFound(getInvoice(store, id), 'Invoice', id) as Invoice
  if (inv.status === 'paid') throw new FinanceStateError('Invoice is already paid', 'status')
  if (inv.status === 'void') throw new FinanceStateError('Cannot pay a void invoice', 'status')
  if (amount.amount > inv.amountDue.amount) throw new FinanceValidationError('Payment exceeds amount due', 'amount')
  inv.amountPaid = { ...inv.amountPaid, amount: inv.amountPaid.amount + amount.amount, amountInBaseCurrency: inv.amountPaid.amountInBaseCurrency + amount.amountInBaseCurrency }
  inv.amountDue = { ...inv.amountDue, amount: inv.amountDue.amount - amount.amount, amountInBaseCurrency: inv.amountDue.amountInBaseCurrency - amount.amountInBaseCurrency }
  if (inv.amountDue.amount <= 0) { inv.status = 'paid'; inv.paidAt = nowIso() } else { inv.status = 'partially_paid' }
  inv.updatedAt = nowIso()
  appendEvent(store, 'finance.invoice_payment', { id, amount: amount.amount, status: inv.status })
  return inv
}

export function createPayout(store: FinanceStore, input: CreatePayoutInput): Payout {
  validateMoney(input.amount, 'amount')
  if (input.amount.amount > FINANCE_CONFIG.maxPayoutAmount) throw new FinanceValidationError('Payout amount exceeds maximum', 'amount')
  if (!input.bankAccount?.accountLast4) throw new FinanceValidationError('Bank account required', 'bankAccount')
  if (!input.periodStart || !input.periodEnd) throw new FinanceValidationError('Period required', 'period')
  if (!input.arrivalDate) throw new FinanceValidationError('Arrival date required', 'arrivalDate')
  store.payoutSequence += 1
  const fee: Money = { amount: 0, currency: input.amount.currency, amountInBaseCurrency: 0, exchangeRate: input.amount.exchangeRate }
  const net: Money = { amount: input.amount.amount, currency: input.amount.currency, amountInBaseCurrency: input.amount.amountInBaseCurrency, exchangeRate: input.amount.exchangeRate }
  const now = nowIso()
  const p: Payout = {
    id: generateId('pay'),
    payoutNumber: `PAY-${String(store.payoutSequence).padStart(6, '0')}`,
    status: 'pending',
    amount: { ...input.amount },
    fee,
    net,
    bankAccount: { ...input.bankAccount },
    method: input.method,
    periodStart: input.periodStart,
    periodEnd: input.periodEnd,
    transactionIds: [...input.transactionIds],
    arrivalDate: input.arrivalDate,
    createdAt: now,
    updatedAt: now,
  }
  store.payouts.set(p.id, p)
  appendEvent(store, 'finance.payout_created', { id: p.id, number: p.payoutNumber, amount: p.amount.amount })
  return p
}

export function transitionPayout(store: FinanceStore, id: string, to: PayoutStatus): Payout {
  if (!isValidPayoutStatus(to)) throw new FinanceValidationError(`Invalid payout status: ${to}`, 'status')
  const p = assertFound(getPayout(store, id), 'Payout', id) as Payout
  if (!isPayoutStatusTransitionAllowed(p.status, to)) throw new FinanceStateError(`Cannot transition payout from '${p.status}' to '${to}'`, 'status')
  p.status = to
  p.updatedAt = nowIso()
  appendEvent(store, 'finance.payout_status_changed', { id, status: to })
  return p
}

export function createTaxRate(store: FinanceStore, input: CreateTaxRateInput): TaxRate {
  if (!input.code || input.code.trim().length === 0) throw new FinanceValidationError('Code is required', 'code')
  if (!input.name) throw new FinanceValidationError('Name is required', 'name')
  if (!isValidTaxType(input.type)) throw new FinanceValidationError(`Invalid tax type: ${input.type}`, 'type')
  if (input.rate < FINANCE_CONFIG.minTaxRate || input.rate > FINANCE_CONFIG.maxTaxRate) throw new FinanceValidationError('Rate out of range', 'rate')
  if (!input.countryCode) throw new FinanceValidationError('Country code required', 'countryCode')
  assertUnique(listAllTaxRates(store), (t) => t.code === input.code, `Tax rate with code '${input.code}' already exists`)
  const now = nowIso()
  const tr: TaxRate = {
    id: generateId('tax'),
    code: input.code,
    name: input.name,
    type: input.type,
    rate: input.rate,
    countryCode: input.countryCode,
    description: input.description,
    isActive: input.isActive,
    isInclusive: input.isInclusive,
    createdAt: now,
    updatedAt: now,
    ...(input.region ? { region: input.region } : {}),
    ...(input.postalCodePattern ? { postalCodePattern: input.postalCodePattern } : {}),
  }
  store.taxRates.set(tr.id, tr)
  appendEvent(store, 'finance.tax_rate_created', { id: tr.id, code: tr.code, rate: tr.rate })
  return tr
}

export function updateTaxRate(store: FinanceStore, id: string, patch: UpdateTaxRateInput): TaxRate {
  const t = assertFound(getTaxRate(store, id), 'TaxRate', id) as TaxRate
  if (patch.name !== undefined) t.name = patch.name
  if (patch.type !== undefined) {
    if (!isValidTaxType(patch.type)) throw new FinanceValidationError(`Invalid type: ${patch.type}`, 'type')
    t.type = patch.type
  }
  if (patch.rate !== undefined) {
    if (patch.rate < FINANCE_CONFIG.minTaxRate || patch.rate > FINANCE_CONFIG.maxTaxRate) throw new FinanceValidationError('Rate out of range', 'rate')
    t.rate = patch.rate
  }
  if (patch.countryCode !== undefined) t.countryCode = patch.countryCode
  if (patch.region !== undefined) t.region = patch.region
  if (patch.postalCodePattern !== undefined) t.postalCodePattern = patch.postalCodePattern
  if (patch.description !== undefined) t.description = patch.description
  if (patch.isActive !== undefined) t.isActive = patch.isActive
  if (patch.isInclusive !== undefined) t.isInclusive = patch.isInclusive
  t.updatedAt = nowIso()
  appendEvent(store, 'finance.tax_rate_updated', { id, rate: t.rate, isActive: t.isActive })
  return t
}

export function deleteTaxRate(store: FinanceStore, id: string): void {
  const t = assertFound(getTaxRate(store, id), 'TaxRate', id) as TaxRate
  store.taxRates.delete(id)
  appendEvent(store, 'finance.tax_rate_deleted', { id, code: t.code })
}

export function createRefund(store: FinanceStore, transactionId: string, amount: Money, reason: Refund['reason'], requestedBy: string, notes: string): Refund {
  validateMoney(amount, 'amount')
  if (!transactionId) throw new FinanceValidationError('Transaction ID required', 'transactionId')
  const t = assertFound(getTransaction(store, transactionId), 'Transaction', transactionId) as Transaction
  if (t.status === 'refunded' || t.status === 'voided' || t.status === 'failed') throw new FinanceStateError(`Cannot refund transaction in status '${t.status}'`, 'status')
  if (amount.amount > t.amount.amount) throw new FinanceValidationError('Refund exceeds transaction amount', 'amount')
  store.refundSequence += 1
  const now = nowIso()
  const r: Refund = { id: generateId('ref'), refundNumber: `REF-${String(store.refundSequence).padStart(6, '0')}`, transactionId, amount: { ...amount }, reason, status: 'pending', requestedBy, notes, createdAt: now, updatedAt: now }
  store.refunds.set(r.id, r)
  appendEvent(store, 'finance.refund_created', { id: r.id, transactionId, amount: amount.amount })
  return r
}

export function processRefund(store: FinanceStore, id: string, processedBy: string): Refund {
  const r = assertFound(store.refunds.get(id), 'Refund', id) as Refund
  if (r.status !== 'pending') throw new FinanceStateError(`Cannot process refund in status '${r.status}'`, 'status')
  r.status = 'succeeded'
  r.processedBy = processedBy
  r.processedAt = nowIso()
  r.updatedAt = nowIso()
  if (r.amount.amount >= store.transactions.get(r.transactionId)!.amount.amount) {
    transitionTransaction(store, r.transactionId, 'refunded')
  } else {
    transitionTransaction(store, r.transactionId, 'partially_refunded')
  }
  appendEvent(store, 'finance.refund_processed', { id, processedBy })
  return r
}

export function postLedgerEntry(store: FinanceStore, accountCode: string, accountName: string, accountType: LedgerEntry['accountType'], debit: Money, credit: Money, transactionId: string, description: string, period: string): LedgerEntry {
  validateMoney(debit, 'debit')
  validateMoney(credit, 'credit')
  store.ledgerSequence += 1
  const now = nowIso()
  const e: LedgerEntry = { id: generateId('led'), accountCode, accountName, accountType, debit: { ...debit }, credit: { ...credit }, transactionId, description, postedAt: now, period, createdAt: now }
  store.ledger.set(e.id, e)
  appendEvent(store, 'finance.ledger_posted', { id: e.id, accountCode, transactionId, debit: debit.amount, credit: credit.amount })
  return e
}

export function getFinanceStats(store: FinanceStore): FinanceStats {
  const transactions = listAllTransactions(store)
  const invoices = listAllInvoices(store)
  const payouts = listAllPayouts(store)
  const taxRates = listAllTaxRates(store)
  const refunds = listAllRefunds(store)
  const byStatus: Record<string, number> = { pending: 0, authorized: 0, captured: 0, settled: 0, refunded: 0, partially_refunded: 0, voided: 0, failed: 0, disputed: 0, chargeback: 0 }
  for (const t of transactions) byStatus[t.status] = (byStatus[t.status] ?? 0) + 1
  const byType: Record<string, number> = { sale: 0, refund: 0, chargeback: 0, adjustment: 0, fee: 0, payout: 0, disbursement: 0, tax: 0, shipping: 0, discount: 0 }
  for (const t of transactions) byType[t.type] = (byType[t.type] ?? 0) + 1
  const byMethod: Record<string, number> = {}
  for (const t of transactions) byMethod[t.paymentMethod.type] = (byMethod[t.paymentMethod.type] ?? 0) + 1
  const sales = transactions.filter((t) => t.type === 'sale' && (t.status === 'captured' || t.status === 'settled'))
  const totalRevenue = sales.reduce((a, b) => a + b.amount.amountInBaseCurrency, 0)
  const totalRefundsAmount = transactions.filter((t) => t.type === 'refund' && (t.status === 'refunded' || t.status === 'partially_refunded')).reduce((a, b) => a + b.amount.amountInBaseCurrency, 0)
  const totalFees = transactions.reduce((a, b) => a + b.fee.amountInBaseCurrency, 0)
  const netRevenue = totalRevenue - totalRefundsAmount - totalFees
  const successCount = transactions.filter((t) => t.status === 'captured' || t.status === 'settled').length
  const completed = transactions.length
  const averageTransactionValue = sales.length > 0 ? Math.round(totalRevenue / sales.length) : 0
  const successRate = completed > 0 ? Math.round((successCount / completed) * 10000) / 100 : 0
  const byInvoiceStatus: Record<string, number> = { draft: 0, open: 0, paid: 0, partially_paid: 0, overdue: 0, void: 0, uncollectible: 0, written_off: 0 }
  for (const i of invoices) byInvoiceStatus[i.status] = (byInvoiceStatus[i.status] ?? 0) + 1
  const invoiceTotalOutstanding = invoices.filter((i) => i.status === 'open' || i.status === 'partially_paid').reduce((a, b) => a + b.amountDue.amount, 0)
  const invoiceTotalOverdue = invoices.filter((i) => i.status === 'overdue').reduce((a, b) => a + b.amountDue.amount, 0)
  const byPayoutStatus: Record<string, number> = { pending: 0, in_transit: 0, paid: 0, failed: 0, returned: 0, cancelled: 0 }
  for (const p of payouts) byPayoutStatus[p.status] = (byPayoutStatus[p.status] ?? 0) + 1
  const payoutTotalPending = payouts.filter((p) => p.status === 'pending' || p.status === 'in_transit').reduce((a, b) => a + b.amount.amount, 0)
  const payoutTotalPaid = payouts.filter((p) => p.status === 'paid').reduce((a, b) => a + b.amount.amount, 0)
  return {
    totalTransactions: transactions.length,
    byTransactionStatus: byStatus as FinanceStats['byTransactionStatus'],
    byTransactionType: byType as FinanceStats['byTransactionType'],
    byPaymentMethod: byMethod as FinanceStats['byPaymentMethod'],
    totalRevenue,
    totalRefunds: totalRefundsAmount,
    totalFees,
    netRevenue,
    averageTransactionValue,
    successRate,
    totalInvoices: invoices.length,
    byInvoiceStatus: byInvoiceStatus as FinanceStats['byInvoiceStatus'],
    invoiceTotalOutstanding,
    invoiceTotalOverdue,
    totalPayouts: payouts.length,
    byPayoutStatus: byPayoutStatus as FinanceStats['byPayoutStatus'],
    payoutTotalPending,
    payoutTotalPaid,
    totalTaxRates: taxRates.length,
    activeTaxRates: listActiveTaxRates(store).length,
    totalLedgerEntries: store.ledger.size,
    refundCount: refunds.length,
  }
}

export { listActiveTaxRates, listAllInvoices, listAllLedger, listAllPayouts, listAllRefunds, listAllTaxRates, listAllTransactions, getInvoice, getPayout, getTaxRate, getTransaction }
