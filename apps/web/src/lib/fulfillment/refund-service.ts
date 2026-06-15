import type {
  CreateRefundInput,
  FulfillmentRefund,
  FulfillmentResult,
  FulfillmentStore,
  RefundStatus,
} from './fulfillment-types'
import { appendFulfillmentEvent, nextRefundSequence } from './fulfillment-store'
import { err, generateId, generateRefundNumber, isRefundTerminal, nowIso, ok } from './fulfillment-helpers'

const VALID_REFUND_TRANSITIONS: Record<RefundStatus, RefundStatus[]> = {
  pending: ['processing', 'failed', 'cancelled'],
  processing: ['succeeded', 'failed', 'requires_action', 'cancelled'],
  succeeded: [],
  failed: ['pending', 'cancelled'],
  cancelled: [],
  requires_action: ['processing', 'failed', 'cancelled'],
}

export function canTransitionRefundStatus(from: RefundStatus, to: RefundStatus): boolean {
  if (from === to) return true
  const allowed = VALID_REFUND_TRANSITIONS[from] ?? []
  return allowed.includes(to)
}

export function createRefund(
  store: FulfillmentStore,
  input: CreateRefundInput,
): FulfillmentResult<FulfillmentRefund> {
  if (!input.orderId) return err('missing_order_id', 'orderId is required', 'orderId')
  if (!input.orderNumber) return err('missing_order_number', 'orderNumber is required', 'orderNumber')
  if (!input.customerId) return err('missing_customer_id', 'customerId is required', 'customerId')
  if (!input.customerEmail) return err('missing_customer_email', 'customerEmail is required', 'customerEmail')
  if (typeof input.amount !== 'number' || input.amount <= 0) return err('invalid_amount', 'amount must be a positive number', 'amount')
  if (!input.currency) return err('missing_currency', 'currency is required', 'currency')
  if (!input.method) return err('missing_method', 'method is required', 'method')
  if (!input.reason) return err('missing_reason', 'reason is required', 'reason')
  if (!input.issuedBy) return err('missing_issued_by', 'issuedBy is required', 'issuedBy')

  const id = generateId('ref')
  const refundNumber = generateRefundNumber(nextRefundSequence(store))
  const now = nowIso()
  const refund: FulfillmentRefund = {
    id,
    refundNumber,
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    ...(input.paymentIntentId !== undefined ? { paymentIntentId: input.paymentIntentId } : {}),
    ...(input.returnId !== undefined ? { returnId: input.returnId } : {}),
    customerId: input.customerId,
    customerEmail: input.customerEmail,
    amount: input.amount,
    currency: input.currency,
    method: input.method,
    status: 'pending',
    reason: input.reason,
    ...(input.description !== undefined ? { description: input.description } : {}),
    issuedBy: input.issuedBy,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    createdAt: now,
    updatedAt: now,
  }
  store.refunds.set(id, refund)
  appendFulfillmentEvent(store, 'refund.created', { refundId: id, refundNumber, orderId: input.orderId, amount: input.amount, currency: input.currency, method: input.method })
  return ok(refund)
}

export function transitionRefund(
  store: FulfillmentStore,
  refundId: string,
  to: RefundStatus,
  details?: { failureReason?: string; approvedBy?: string },
): FulfillmentResult<FulfillmentRefund> {
  const refund = store.refunds.get(refundId)
  if (!refund) return err('not_found', `refund '${refundId}' was not found`, 'refundId')
  if (!canTransitionRefundStatus(refund.status, to)) {
    return err('invalid_state_transition', `Cannot transition refund from '${refund.status}' to '${to}'`, 'status')
  }
  const next: FulfillmentRefund = {
    ...refund,
    status: to,
    updatedAt: nowIso(),
    ...(to === 'succeeded' ? { settledAt: nowIso() } : {}),
    ...(to === 'cancelled' ? { cancelledAt: nowIso() } : {}),
    ...(to === 'failed' && details?.failureReason !== undefined ? { failureReason: details.failureReason } : {}),
    ...(details?.approvedBy !== undefined && !refund.approvedBy ? { approvedBy: details.approvedBy } : {}),
  }
  store.refunds.set(refundId, next)
  appendFulfillmentEvent(store, 'refund.status_changed', { refundId, from: refund.status, to, ...(details?.failureReason !== undefined ? { failureReason: details.failureReason } : {}) })
  return ok(next)
}

export function getRefund(store: FulfillmentStore, refundId: string): FulfillmentRefund | null {
  return store.refunds.get(refundId) ?? null
}

export function listRefunds(store: FulfillmentStore, filter?: { orderId?: string; returnId?: string; status?: RefundStatus }): FulfillmentRefund[] {
  let results = Array.from(store.refunds.values())
  if (filter?.orderId) results = results.filter((r) => r.orderId === filter.orderId)
  if (filter?.returnId) results = results.filter((r) => r.returnId === filter.returnId)
  if (filter?.status) results = results.filter((r) => r.status === filter.status)
  return results.sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function totalRefundedForOrder(store: FulfillmentStore, orderId: string): number {
  return listRefunds(store, { orderId })
    .filter((r) => r.status === 'succeeded')
    .reduce((sum, r) => sum + r.amount, 0)
}

export function canIssueRefundForMethod(method: FulfillmentRefund['method']): boolean {
  void method
  return true
}

export function isRefundFinal(status: RefundStatus): boolean {
  return isRefundTerminal(status)
}
