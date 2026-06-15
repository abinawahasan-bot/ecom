import type {
  CreateShipmentEventInput,
  CreateShipmentInput,
  FulfillmentResult,
  FulfillmentStore,
  Shipment,
  ShipmentEvent,
  ShipmentStatus,
} from './fulfillment-types'
import { appendFulfillmentEvent } from './fulfillment-store'
import { err, generateId, generateTrackingNumber, isShipmentTerminal, nowIso, ok } from './fulfillment-helpers'

const VALID_SHIPMENT_TRANSITIONS: Record<ShipmentStatus, ShipmentStatus[]> = {
  pending: ['picked_up', 'delivery_exception', 'lost'],
  picked_up: ['in_transit', 'delivery_exception', 'lost', 'returned_to_sender'],
  in_transit: ['out_for_delivery', 'delivery_exception', 'lost', 'returned_to_sender'],
  out_for_delivery: ['delivered', 'delivery_exception', 'returned_to_sender', 'lost'],
  delivered: [],
  delivery_exception: ['in_transit', 'out_for_delivery', 'returned_to_sender', 'lost'],
  returned_to_sender: [],
  lost: [],
}

export function canTransitionShipmentStatus(from: ShipmentStatus, to: ShipmentStatus): boolean {
  if (from === to) return true
  const allowed = VALID_SHIPMENT_TRANSITIONS[from] ?? []
  return allowed.includes(to)
}

export function buildTrackingUrl(carrier: Shipment['carrier'], trackingNumber: string): string {
  switch (carrier) {
    case 'ups':
      return `https://www.ups.com/track?tracknum=${trackingNumber}`
    case 'fedex':
      return `https://www.fedex.com/fedextrack/?trknbr=${trackingNumber}`
    case 'dhl':
      return `https://www.dhl.com/global-en/home/tracking.html?tracking-id=${trackingNumber}`
    case 'usps':
      return `https://tools.usps.com/go/TrackConfirmAction?tLabels=${trackingNumber}`
    case 'jne':
      return `https://www.jne.co.id/id/beranda?awb=${trackingNumber}`
    case 'jnt':
      return `https://www.jet.co.id/track?awb=${trackingNumber}`
    case 'sicepat':
      return `https://www.sicepat.com/checkAwb?awb=${trackingNumber}`
    case 'pos':
      return `https://www.posindonesia.co.id/id/tracking?awb=${trackingNumber}`
    case 'anteraja':
      return `https://www.anteraja.id/tracking?awb=${trackingNumber}`
    case 'ninja':
      return `https://www.ninjaxpress.co/id/track?awb=${trackingNumber}`
    case 'other':
      return ''
  }
}

export function createShipment(
  store: FulfillmentStore,
  input: CreateShipmentInput,
): FulfillmentResult<Shipment> {
  if (!input.orderId) return err('missing_order_id', 'orderId is required', 'orderId')
  if (!input.orderNumber) return err('missing_order_number', 'orderNumber is required', 'orderNumber')
  if (!input.carrier) return err('missing_carrier', 'carrier is required', 'carrier')
  if (!input.origin || !input.origin.street1) return err('missing_origin', 'origin.street1 is required', 'origin.street1')
  if (!input.destination || !input.destination.street1) return err('missing_destination', 'destination.street1 is required', 'destination.street1')
  if (!Array.isArray(input.items) || input.items.length === 0) return err('missing_items', 'items must be a non-empty array', 'items')
  if (typeof input.shippingCost !== 'number' || input.shippingCost < 0) {
    return err('invalid_shipping_cost', 'shippingCost must be a non-negative number', 'shippingCost')
  }
  if (!input.currency) return err('missing_currency', 'currency is required', 'currency')

  const trackingNumber = input.trackingNumber ?? generateTrackingNumber(input.carrier)
  const id = generateId('shp')
  const now = nowIso()
  const shipment: Shipment = {
    id,
    orderId: input.orderId,
    orderNumber: input.orderNumber,
    carrier: input.carrier,
    ...(input.carrierService !== undefined ? { carrierService: input.carrierService } : {}),
    trackingNumber,
    trackingUrl: buildTrackingUrl(input.carrier, trackingNumber),
    status: 'pending',
    origin: input.origin,
    destination: input.destination,
    items: input.items,
    ...(input.weightGrams !== undefined ? { weightGrams: input.weightGrams } : {}),
    ...(input.dimensions !== undefined ? { dimensions: input.dimensions } : {}),
    ...(input.declaredValue !== undefined ? { declaredValue: input.declaredValue } : {}),
    ...(input.insuranceAmount !== undefined ? { insuranceAmount: input.insuranceAmount } : {}),
    shippingCost: input.shippingCost,
    currency: input.currency,
    ...(input.estimatedPickupAt !== undefined ? { estimatedPickupAt: input.estimatedPickupAt } : {}),
    ...(input.estimatedDeliveryAt !== undefined ? { estimatedDeliveryAt: input.estimatedDeliveryAt } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    events: [],
    createdAt: now,
    updatedAt: now,
  }
  store.shipments.set(id, shipment)
  appendFulfillmentEvent(store, 'shipment.created', { shipmentId: id, orderId: input.orderId, carrier: input.carrier, trackingNumber })
  return ok(shipment)
}

export function addShipmentEvent(
  store: FulfillmentStore,
  shipmentId: string,
  input: CreateShipmentEventInput,
): FulfillmentResult<ShipmentEvent> {
  const shipment = store.shipments.get(shipmentId)
  if (!shipment) return err('not_found', `shipment '${shipmentId}' was not found`, 'shipmentId')
  if (!input.status) return err('missing_status', 'status is required', 'status')
  if (!input.description) return err('missing_description', 'description is required', 'description')

  if (isShipmentTerminal(shipment.status)) {
    return err('invalid_state_transition', `Shipment is in terminal state '${shipment.status}'`, 'status')
  }
  if (!canTransitionShipmentStatus(shipment.status, input.status)) {
    return err('invalid_state_transition', `Cannot transition shipment from '${shipment.status}' to '${input.status}'`, 'status')
  }

  const event: ShipmentEvent = {
    id: generateId('shevt'),
    shipmentId,
    status: input.status,
    description: input.description,
    ...(input.location !== undefined ? { location: input.location } : {}),
    occurredAt: input.occurredAt ?? nowIso(),
    source: input.source ?? 'carrier',
    ...(input.signedBy !== undefined ? { signedBy: input.signedBy } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
  }

  const next: Shipment = {
    ...shipment,
    status: input.status,
    events: [...shipment.events, event],
    updatedAt: nowIso(),
    ...(input.status === 'picked_up' && !shipment.pickedUpAt ? { pickedUpAt: event.occurredAt } : {}),
    ...(input.status === 'delivered' ? { deliveredAt: event.occurredAt } : {}),
  }
  store.shipments.set(shipmentId, next)
  appendFulfillmentEvent(store, 'shipment.event_added', { shipmentId, eventId: event.id, status: input.status, location: input.location ?? null })
  return ok(event)
}

export function getShipment(store: FulfillmentStore, shipmentId: string): Shipment | null {
  return store.shipments.get(shipmentId) ?? null
}

export function listShipmentEvents(shipment: Shipment): ShipmentEvent[] {
  return [...shipment.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
}

export function updateShipmentCarrier(
  store: FulfillmentStore,
  shipmentId: string,
  updates: { trackingNumber?: string; carrierService?: string; labelUrl?: string; estimatedDeliveryAt?: string },
): FulfillmentResult<Shipment> {
  const shipment = store.shipments.get(shipmentId)
  if (!shipment) return err('not_found', `shipment '${shipmentId}' was not found`, 'shipmentId')
  const next: Shipment = {
    ...shipment,
    ...(updates.trackingNumber !== undefined ? { trackingNumber: updates.trackingNumber, trackingUrl: buildTrackingUrl(shipment.carrier, updates.trackingNumber) } : {}),
    ...(updates.carrierService !== undefined ? { carrierService: updates.carrierService } : {}),
    ...(updates.labelUrl !== undefined ? { labelUrl: updates.labelUrl } : {}),
    ...(updates.estimatedDeliveryAt !== undefined ? { estimatedDeliveryAt: updates.estimatedDeliveryAt } : {}),
    updatedAt: nowIso(),
  }
  store.shipments.set(shipmentId, next)
  return ok(next)
}
