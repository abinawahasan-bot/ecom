import type {
  CreateInvoiceInput,
  FulfillmentResult,
  FulfillmentStore,
  Invoice,
  InvoiceStatus,
} from './fulfillment-types'
import { appendFulfillmentEvent, getOrCreateInvoice, nextInvoiceSequence } from './fulfillment-store'
import { addDays, err, generateId, generateInvoiceNumber, isInvoiceTerminal, nowIso, ok } from './fulfillment-helpers'

const VALID_INVOICE_TRANSITIONS: Record<InvoiceStatus, InvoiceStatus[]> = {
  draft: ['issued', 'void'],
  issued: ['sent', 'partially_paid', 'paid', 'overdue', 'void'],
  sent: ['partially_paid', 'paid', 'overdue', 'void'],
  partially_paid: ['paid', 'overdue', 'void'],
  paid: ['refunded', 'void'],
  overdue: ['partially_paid', 'paid', 'void'],
  void: [],
  refunded: [],
}

export function canTransitionInvoiceStatus(from: InvoiceStatus, to: InvoiceStatus): boolean {
  if (from === to) return true
  const allowed = VALID_INVOICE_TRANSITIONS[from] ?? []
  return allowed.includes(to)
}

export function computeInvoiceTotals(invoice: Pick<Invoice, 'items' | 'shippingTotal' | 'discountTotal' | 'tipTotal' | 'taxes'>) {
  const subtotal = invoice.items.reduce((sum, item) => sum + item.totalPrice, 0)
  const discountTotal = invoice.discountTotal
  const taxTotal = invoice.taxes.reduce((sum, t) => sum + t.amount, 0)
  const shippingTotal = invoice.shippingTotal
  const tipTotal = invoice.tipTotal
  const grandTotal = Math.max(0, subtotal - discountTotal + taxTotal + shippingTotal + tipTotal)
  return { subtotal, discountTotal, taxTotal, shippingTotal, tipTotal, grandTotal }
}

export function createInvoice(
  store: FulfillmentStore,
  input: CreateInvoiceInput,
  options: { numberPrefix?: string; defaultPaymentTermsDays?: number } = {},
): FulfillmentResult<Invoice> {
  if (!input.orderId) return err('missing_order_id', 'orderId is required', 'orderId')
  if (!input.orderNumber) return err('missing_order_number', 'orderNumber is required', 'orderNumber')
  if (!input.customerId) return err('missing_customer_id', 'customerId is required', 'customerId')
  if (!input.customerEmail) return err('missing_customer_email', 'customerEmail is required', 'customerEmail')
  if (!Array.isArray(input.items) || input.items.length === 0) return err('missing_items', 'items must be a non-empty array', 'items')
  if (!input.currency) return err('missing_currency', 'currency is required', 'currency')
  if (!input.billingAddress) return err('missing_billing_address', 'billingAddress is required', 'billingAddress')

  for (const item of input.items) {
    if (item.quantity <= 0) return err('invalid_quantity', `Item ${item.name} quantity must be positive`, 'items')
    if (item.unitPrice < 0) return err('invalid_unit_price', `Item ${item.name} unitPrice must be non-negative`, 'items')
    if (item.totalPrice < 0) return err('invalid_total_price', `Item ${item.name} totalPrice must be non-negative`, 'items')
  }

  const id = generateId('inv')
  const prefix = options.numberPrefix ?? 'INV'
  const invoiceNumber = generateInvoiceNumber(nextInvoiceSequence(store), prefix)
  const now = nowIso()
  const paymentTermsDays = input.paymentTermsDays ?? options.defaultPaymentTermsDays ?? 30
  const paymentTerms = input.paymentTerms ?? `Net ${paymentTermsDays}`

  const draft: Omit<Invoice, 'amountDue'> = {
    id,
    invoiceNumber,
    ...(input.reference !== undefined ? { reference: input.reference } : {}),
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    customerId: input.customerId,
    customerEmail: input.customerEmail,
    status: input.status ?? 'draft',
    currency: input.currency,
    items: input.items,
    subtotal: 0,
    discountTotal: input.discountTotal ?? 0,
    shippingTotal: input.shippingTotal ?? 0,
    taxTotal: 0,
    tipTotal: input.tipTotal ?? 0,
    grandTotal: 0,
    amountPaid: 0,
    amountRefunded: 0,
    taxes: input.taxes ?? [],
    billingAddress: input.billingAddress,
    ...(input.shippingAddress !== undefined ? { shippingAddress: input.shippingAddress } : {}),
    paymentTerms,
    paymentTermsDays,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.internalNotes !== undefined ? { internalNotes: input.internalNotes } : {}),
    ...(input.poNumber !== undefined ? { poNumber: input.poNumber } : {}),
    createdAt: now,
    updatedAt: now,
  }
  const totals = computeInvoiceTotals(draft)
  const invoice: Invoice = {
    ...draft,
    ...totals,
    amountDue: totals.grandTotal,
    ...(input.status && input.status !== 'draft' ? { issuedAt: now } : {}),
    ...(input.dueAt !== undefined ? { dueAt: input.dueAt } : paymentTermsDays > 0 ? { dueAt: addDays(now, paymentTermsDays) } : {}),
  }
  store.invoices.set(id, invoice)
  appendFulfillmentEvent(store, 'invoice.created', { invoiceId: id, invoiceNumber, orderId: input.orderId, grandTotal: totals.grandTotal, currency: input.currency })
  return ok(invoice)
}

export function updateInvoiceStatus(
  store: FulfillmentStore,
  invoiceId: string,
  toStatus: InvoiceStatus,
): FulfillmentResult<Invoice> {
  const invoice = getOrCreateInvoice(store, invoiceId)
  if (!invoice) return err('not_found', `invoice '${invoiceId}' was not found`, 'invoiceId')
  if (!canTransitionInvoiceStatus(invoice.status, toStatus)) {
    return err('invalid_state_transition', `Cannot transition invoice from '${invoice.status}' to '${toStatus}'`, 'status')
  }
  const now = nowIso()
  const next: Invoice = {
    ...invoice,
    status: toStatus,
    updatedAt: now,
    ...(toStatus === 'issued' && !invoice.issuedAt ? { issuedAt: now } : {}),
    ...(toStatus === 'sent' && !invoice.sentAt ? { sentAt: now } : {}),
    ...(toStatus === 'paid' && !invoice.paidAt ? { paidAt: now, amountDue: 0 } : {}),
    ...(toStatus === 'void' && !invoice.voidedAt ? { voidedAt: now } : {}),
    ...(toStatus === 'refunded' && !invoice.refundedAt ? { refundedAt: now } : {}),
  }
  store.invoices.set(invoiceId, next)
  appendFulfillmentEvent(store, 'invoice.status_changed', { invoiceId, from: invoice.status, to: toStatus })
  return ok(next)
}

export function recordInvoicePayment(store: FulfillmentStore, invoiceId: string, amount: number): FulfillmentResult<Invoice> {
  const invoice = getOrCreateInvoice(store, invoiceId)
  if (!invoice) return err('not_found', `invoice '${invoiceId}' was not found`, 'invoiceId')
  if (isInvoiceTerminal(invoice.status)) return err('invalid_state_transition', `Cannot record payment for invoice in terminal state '${invoice.status}'`, 'amount')
  if (typeof amount !== 'number' || amount <= 0) return err('invalid_amount', 'amount must be a positive number', 'amount')
  if (amount > invoice.amountDue) return err('amount_exceeds_due', `Amount ${amount} exceeds amount due ${invoice.amountDue}`, 'amount')

  const newAmountPaid = invoice.amountPaid + amount
  const newAmountDue = Math.max(0, invoice.grandTotal - newAmountPaid)
  const nextStatus: InvoiceStatus = newAmountDue === 0 ? 'paid' : 'partially_paid'
  if (!canTransitionInvoiceStatus(invoice.status, nextStatus)) {
    return err('invalid_state_transition', `Cannot transition invoice from '${invoice.status}' to '${nextStatus}'`, 'amount')
  }
  const now = nowIso()
  const next: Invoice = {
    ...invoice,
    amountPaid: newAmountPaid,
    amountDue: newAmountDue,
    status: nextStatus,
    updatedAt: now,
    ...(nextStatus === 'paid' ? { paidAt: now } : {}),
  }
  store.invoices.set(invoiceId, next)
  appendFulfillmentEvent(store, 'invoice.payment_recorded', { invoiceId, amount, newAmountPaid, newAmountDue, nextStatus })
  return ok(next)
}

export function recordInvoiceRefund(store: FulfillmentStore, invoiceId: string, amount: number): FulfillmentResult<Invoice> {
  const invoice = getOrCreateInvoice(store, invoiceId)
  if (!invoice) return err('not_found', `invoice '${invoiceId}' was not found`, 'invoiceId')
  if (typeof amount !== 'number' || amount <= 0) return err('invalid_amount', 'amount must be a positive number', 'amount')
  if (amount > invoice.amountPaid) return err('amount_exceeds_paid', `Refund amount ${amount} exceeds amount paid ${invoice.amountPaid}`, 'amount')

  const newRefunded = invoice.amountRefunded + amount
  const next: Invoice = {
    ...invoice,
    amountRefunded: newRefunded,
    amountDue: Math.max(0, invoice.grandTotal - invoice.amountPaid),
    status: newRefunded === invoice.amountPaid ? 'refunded' : invoice.status,
    updatedAt: nowIso(),
    ...(newRefunded === invoice.amountPaid && !invoice.refundedAt ? { refundedAt: nowIso() } : {}),
  }
  store.invoices.set(invoiceId, next)
  appendFulfillmentEvent(store, 'invoice.refund_recorded', { invoiceId, amount, newRefunded })
  return ok(next)
}

export function getInvoice(store: FulfillmentStore, invoiceId: string): Invoice | null {
  return getOrCreateInvoice(store, invoiceId)
}

export function listInvoices(store: FulfillmentStore, filter?: { orderId?: string; customerId?: string; status?: InvoiceStatus }): Invoice[] {
  let results = Array.from(store.invoices.values())
  if (filter?.orderId) results = results.filter((i) => i.orderId === filter.orderId)
  if (filter?.customerId) results = results.filter((i) => i.customerId === filter.customerId)
  if (filter?.status) results = results.filter((i) => i.status === filter.status)
  return results.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function markInvoiceAsViewed(store: FulfillmentStore, invoiceId: string): FulfillmentResult<Invoice> {
  const invoice = getOrCreateInvoice(store, invoiceId)
  if (!invoice) return err('not_found', `invoice '${invoiceId}' was not found`, 'invoiceId')
  if (invoice.viewedAt) return ok(invoice)
  const next: Invoice = { ...invoice, viewedAt: nowIso(), updatedAt: nowIso() }
  store.invoices.set(invoiceId, next)
  return ok(next)
}

export function checkOverdueInvoices(store: FulfillmentStore, now: string = nowIso()): Invoice[] {
  const overdue: Invoice[] = []
  for (const invoice of store.invoices.values()) {
    if ((invoice.status === 'issued' || invoice.status === 'sent' || invoice.status === 'partially_paid') && invoice.dueAt && invoice.dueAt < now) {
      overdue.push(invoice)
    }
  }
  return overdue
}
