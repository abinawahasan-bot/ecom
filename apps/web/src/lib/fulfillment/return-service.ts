import type {
  CreateReturnInput,
  FulfillmentResult,
  FulfillmentStore,
  Return,
  ReturnEvent,
  ReturnStatus,
  UpdateReturnInput,
} from './fulfillment-types'
import {
  appendFulfillmentEvent,
  getOrCreateTracking,
  nextRmaSequence,
} from './fulfillment-store'
import {
  daysBetween,
  err,
  generateId,
  generateRmaNumber,
  nowIso,
  ok,
} from './fulfillment-helpers'

const VALID_RETURN_TRANSITIONS: Record<ReturnStatus, ReturnStatus[]> = {
  requested: ['awaiting_approval', 'approved', 'rejected', 'cancelled'],
  awaiting_approval: ['approved', 'rejected', 'cancelled'],
  approved: ['shipped', 'cancelled'],
  rejected: ['cancelled'],
  shipped: ['received', 'cancelled'],
  received: ['inspecting', 'cancelled'],
  inspecting: ['awaiting_refund', 'rejected', 'cancelled'],
  awaiting_refund: ['completed', 'cancelled'],
  completed: [],
  cancelled: [],
}

export function canTransitionReturnStatus(from: ReturnStatus, to: ReturnStatus): boolean {
  if (from === to) return true
  const allowed = VALID_RETURN_TRANSITIONS[from] ?? []
  return allowed.includes(to)
}

export function isReturnWithinPolicy(returnCreatedAt: string, deliveredAt: string | undefined, policyDays: number): boolean {
  if (!deliveredAt) return true
  return daysBetween(deliveredAt, returnCreatedAt) <= policyDays
}

export function createReturn(
  store: FulfillmentStore,
  input: CreateReturnInput,
): FulfillmentResult<Return> {
  if (!input.orderId) return err('missing_order_id', 'orderId is required', 'orderId')
  if (!input.orderNumber) return err('missing_order_number', 'orderNumber is required', 'orderNumber')
  if (!input.customerId) return err('missing_customer_id', 'customerId is required', 'customerId')
  if (!input.customerEmail) return err('missing_customer_email', 'customerEmail is required', 'customerEmail')
  if (!input.primaryReason) return err('missing_reason', 'primaryReason is required', 'primaryReason')
  if (!Array.isArray(input.items) || input.items.length === 0) return err('missing_items', 'items must be a non-empty array', 'items')
  if (!input.shippingMethod) return err('missing_shipping_method', 'shippingMethod is required', 'shippingMethod')

  for (const item of input.items) {
    if (item.quantity <= 0) return err('invalid_quantity', 'Item quantity must be positive', 'items')
    if (item.unitPrice < 0) return err('invalid_unit_price', 'Item unitPrice must be non-negative', 'items')
    if (!item.reason) return err('missing_item_reason', `Reason is required for item ${item.productId}`, 'items')
    if (!item.condition) return err('missing_item_condition', `Condition is required for item ${item.productId}`, 'items')
  }

  const policyDays = input.returnPolicyDays ?? 30
  const tracking = getOrCreateTracking(store, input.orderId, input.orderNumber)
  const totalItemValue = input.items.reduce((sum, it) => sum + it.totalPrice, 0)
  const rmaNumber = generateRmaNumber(nextRmaSequence(store))
  const id = generateId('ret')
  const now = nowIso()
  const withinPolicy = isReturnWithinPolicy(now, tracking.deliveredAt, policyDays)
  const restockingFee = withinPolicy ? 0 : Math.round(totalItemValue * 0.1)
  const refundableAmount = totalItemValue - restockingFee

  const ret: Return = {
    id,
    rmaNumber,
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    customerId: input.customerId,
    customerEmail: input.customerEmail,
    ...(input.customerName !== undefined ? { customerName: input.customerName } : {}),
    status: 'requested',
    primaryReason: input.primaryReason,
    items: input.items,
    totalItemValue,
    refundableAmount,
    restockingFee,
    shippingRefund: 0,
    currency: 'USD',
    shippingMethod: input.shippingMethod,
    ...(input.customerNotes !== undefined ? { customerNotes: input.customerNotes } : {}),
    events: [],
    returnPolicyDays: policyDays,
    withinPolicy,
    createdAt: now,
    updatedAt: now,
  }
  store.returns.set(id, ret)
  appendFulfillmentEvent(store, 'return.created', { returnId: id, rmaNumber, orderId: input.orderId, customerId: input.customerId, totalItemValue })
  return ok(ret)
}

function pushReturnEvent(
  store: FulfillmentStore,
  ret: Return,
  event: Omit<ReturnEvent, 'id' | 'returnId' | 'occurredAt'>,
): ReturnEvent {
  const fullEvent: ReturnEvent = {
    id: generateId('retevt'),
    returnId: ret.id,
    occurredAt: nowIso(),
    ...event,
  }
  ret.events.push(fullEvent)
  appendFulfillmentEvent(store, 'return.event_added', { returnId: ret.id, eventId: fullEvent.id, type: event.type, toStatus: event.toStatus ?? null })
  return fullEvent
}

export function updateReturn(
  store: FulfillmentStore,
  returnId: string,
  updates: UpdateReturnInput,
  actor?: { id?: string; name?: string },
): FulfillmentResult<Return> {
  const ret = store.returns.get(returnId)
  if (!ret) return err('not_found', `return '${returnId}' was not found`, 'returnId')

  if (updates.status && updates.status !== ret.status) {
    if (!canTransitionReturnStatus(ret.status, updates.status)) {
      return err('invalid_state_transition', `Cannot transition return from '${ret.status}' to '${updates.status}'`, 'status')
    }
  }

  let resolvedItems = ret.items
  if (updates.resolvedItems) {
    resolvedItems = ret.items.map((item) => {
      const resolved = updates.resolvedItems?.find((r) => r.productId === item.productId && r.variantId === item.variantId)
      if (resolved) {
        return { ...item, resolvedQuantity: resolved.resolvedQuantity, resolvedAmount: resolved.resolvedAmount }
      }
      return item
    })
  }
  const resolvedTotal = resolvedItems.reduce((sum, it) => sum + (it.resolvedAmount ?? it.totalPrice), 0)
  const restockingFee = updates.restockingFee ?? ret.restockingFee
  void ret.shippingRefund
  const newRefundable = Math.max(0, resolvedTotal - restockingFee)

  const next: Return = {
    ...ret,
    ...(updates.status !== undefined ? { status: updates.status } : {}),
    ...(updates.adminNotes !== undefined ? { adminNotes: updates.adminNotes } : {}),
    ...(updates.carrier !== undefined ? { carrier: updates.carrier } : {}),
    ...(updates.trackingNumber !== undefined ? { trackingNumber: updates.trackingNumber } : {}),
    ...(updates.restockingFee !== undefined ? { restockingFee: updates.restockingFee } : {}),
    ...(updates.shippingRefund !== undefined ? { shippingRefund: updates.shippingRefund } : {}),
    items: resolvedItems,
    refundableAmount: updates.resolvedItems ? newRefundable : ret.refundableAmount,
    ...(updates.metadata !== undefined ? { metadata: updates.metadata } : {}),
    updatedAt: nowIso(),
    ...(updates.status === 'received' && !ret.receivedAt ? { receivedAt: nowIso() } : {}),
    ...(updates.status === 'inspecting' && !ret.inspectedAt ? { inspectedAt: nowIso() } : {}),
    ...(updates.status === 'completed' && !ret.completedAt ? { completedAt: nowIso() } : {}),
    ...(updates.status === 'cancelled' && !ret.cancelledAt ? { cancelledAt: nowIso() } : {}),
  }
  store.returns.set(returnId, next)

  if (updates.status && updates.status !== ret.status) {
    pushReturnEvent(store, next, {
      type: 'status_changed',
      fromStatus: ret.status,
      toStatus: updates.status,
      description: `Status changed from ${ret.status} to ${updates.status}`,
      ...(actor?.id !== undefined ? { actorId: actor.id } : {}),
      ...(actor?.name !== undefined ? { actorName: actor.name } : {}),
    })
  }
  if (updates.adminNotes !== undefined && updates.adminNotes !== ret.adminNotes) {
    pushReturnEvent(store, next, {
      type: 'note_added',
      description: 'Admin note updated',
      ...(actor?.id !== undefined ? { actorId: actor.id } : {}),
      ...(actor?.name !== undefined ? { actorName: actor.name } : {}),
    })
  }
  return ok(next)
}

export function attachRefundToReturn(
  store: FulfillmentStore,
  returnId: string,
  refundId: string,
): FulfillmentResult<Return> {
  const ret = store.returns.get(returnId)
  if (!ret) return err('not_found', `return '${returnId}' was not found`, 'returnId')
  const next: Return = { ...ret, refundId, updatedAt: nowIso() }
  store.returns.set(returnId, next)
  pushReturnEvent(store, next, { type: 'refund_issued', description: `Refund ${refundId} issued for return` })
  return ok(next)
}

export function cancelReturn(store: FulfillmentStore, returnId: string, reason?: string, actor?: { id?: string; name?: string }): FulfillmentResult<Return> {
  void reason
  const ret = store.returns.get(returnId)
  if (!ret) return err('not_found', `return '${returnId}' was not found`, 'returnId')
  if (ret.status === 'completed') return err('invalid_state_transition', `Cannot cancel a completed return`, 'status')
  if (ret.status === 'cancelled') return ok(ret)
  return updateReturn(store, returnId, { status: 'cancelled' }, actor)
}

export function getReturn(store: FulfillmentStore, returnId: string): Return | null {
  return store.returns.get(returnId) ?? null
}

export function listReturnEvents(ret: Return): ReturnEvent[] {
  return [...ret.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
}
