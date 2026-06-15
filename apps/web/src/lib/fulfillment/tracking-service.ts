import type {
  CreateTrackingEventInput,
  FulfillmentResult,
  OrderTracking,
  OrderTrackingStatus,
  TrackingEvent,
} from './fulfillment-types'
import { appendFulfillmentEvent, getOrCreateTracking } from './fulfillment-store'
import { generateId, nowIso, ok, err } from './fulfillment-helpers'
import type { FulfillmentStore } from './fulfillment-types'

const VALID_TRANSITIONS: Record<OrderTrackingStatus, OrderTrackingStatus[]> = {
  pending: ['confirmed', 'cancelled', 'on_hold'],
  confirmed: ['processing', 'cancelled', 'on_hold'],
  processing: ['partially_shipped', 'shipped', 'cancelled', 'on_hold'],
  partially_shipped: ['shipped', 'cancelled', 'on_hold'],
  shipped: ['out_for_delivery', 'delivered', 'delivery_exception' as OrderTrackingStatus, 'returned'],
  out_for_delivery: ['delivered', 'delivery_exception' as OrderTrackingStatus, 'returned'],
  delivered: ['returned', 'refunded'],
  cancelled: ['refunded'],
  on_hold: ['confirmed', 'processing', 'cancelled'],
  returned: ['refunded'],
  refunded: [],
}

export function canTransitionTrackingStatus(from: OrderTrackingStatus, to: OrderTrackingStatus): boolean {
  if (from === to) return true
  const allowed = VALID_TRANSITIONS[from] ?? []
  return allowed.includes(to)
}

export function applyTransition(
  store: FulfillmentStore,
  tracking: OrderTracking,
  toStatus: OrderTrackingStatus,
  occurredAt: string,
): OrderTracking {
  const next: OrderTracking = {
    ...tracking,
    status: toStatus,
    updatedAt: nowIso(),
    ...(toStatus === 'delivered' ? { deliveredAt: occurredAt } : {}),
    ...(toStatus === 'cancelled' ? { cancelledAt: occurredAt } : {}),
  }
  store.tracking.set(tracking.orderId, next)
  appendFulfillmentEvent(store, 'tracking.status_changed', { orderId: tracking.orderId, from: tracking.status, to: toStatus, occurredAt })
  return next
}

export function addTrackingEvent(
  store: FulfillmentStore,
  input: CreateTrackingEventInput,
): FulfillmentResult<TrackingEvent> {
  if (!input.orderId) return err('missing_order_id', 'orderId is required', 'orderId')
  if (!input.title || typeof input.title !== 'string') return err('missing_title', 'title is required', 'title')
  if (!input.type) return err('missing_type', 'type is required', 'type')
  if (!input.status) return err('missing_status', 'status is required', 'status')

  const tracking = getOrCreateTracking(store, input.orderId, '')
  const currentStatus: OrderTrackingStatus = tracking.status
  const targetStatus = input.status
  if (!canTransitionTrackingStatus(currentStatus, targetStatus) && currentStatus !== targetStatus) {
    return err('invalid_state_transition', `Cannot transition order from '${currentStatus}' to '${targetStatus}'`, 'status')
  }

  const event: TrackingEvent = {
    id: generateId('evt'),
    orderId: input.orderId,
    type: input.type,
    status: targetStatus,
    title: input.title,
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.location !== undefined ? { location: input.location } : {}),
    occurredAt: input.occurredAt ?? nowIso(),
    source: input.source ?? 'system',
    ...(input.actorId !== undefined ? { actorId: input.actorId } : {}),
    ...(input.actorName !== undefined ? { actorName: input.actorName } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
  }

  const { deliveredAt: existingDelivered, cancelledAt: existingCancelled, ...rest } = tracking
  const updated: OrderTracking = {
    ...rest,
    events: [...tracking.events, event],
    status: targetStatus,
    updatedAt: nowIso(),
    ...(input.location !== undefined ? { currentLocation: input.location } : {}),
    ...(targetStatus === 'delivered' ? { deliveredAt: existingDelivered ?? event.occurredAt } : existingDelivered ? { deliveredAt: existingDelivered } : {}),
    ...(targetStatus === 'cancelled' ? { cancelledAt: existingCancelled ?? event.occurredAt } : existingCancelled ? { cancelledAt: existingCancelled } : {}),
  }
  store.tracking.set(input.orderId, updated)
  appendFulfillmentEvent(store, 'tracking.event_added', { orderId: input.orderId, eventId: event.id, type: input.type })
  return ok(event)
}

export function getOrderTracking(store: FulfillmentStore, orderId: string): OrderTracking | null {
  return store.tracking.get(orderId) ?? null
}

export function setTrackingMeta(
  store: FulfillmentStore,
  orderId: string,
  updates: { carrier?: string; trackingNumber?: string; estimatedDelivery?: string; currentLocation?: string },
): OrderTracking | null {
  const tracking = store.tracking.get(orderId)
  if (!tracking) return null
  const next: OrderTracking = {
    ...tracking,
    ...(updates.carrier !== undefined ? { carrier: updates.carrier as OrderTracking['carrier'] } : {}),
    ...(updates.trackingNumber !== undefined ? { trackingNumber: updates.trackingNumber } : {}),
    ...(updates.estimatedDelivery !== undefined ? { estimatedDelivery: updates.estimatedDelivery } : {}),
    ...(updates.currentLocation !== undefined ? { currentLocation: updates.currentLocation } : {}),
    updatedAt: nowIso(),
  }
  store.tracking.set(orderId, next)
  return next
}

export function listTrackingEvents(tracking: OrderTracking): TrackingEvent[] {
  return [...tracking.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
}
