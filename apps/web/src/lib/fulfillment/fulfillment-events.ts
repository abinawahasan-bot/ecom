import type {
  FulfillmentRefund,
  Invoice,
  OrderTracking,
  Return,
  Shipment,
} from './fulfillment-types'

export type FulfillmentDomainEvent =
  | { type: 'tracking.event_added'; orderId: string; eventId: string; eventType: string; occurredAt: string }
  | { type: 'tracking.status_changed'; orderId: string; from: string; to: string; occurredAt: string }
  | { type: 'shipment.created'; shipmentId: string; orderId: string; carrier: string; trackingNumber: string; occurredAt: string }
  | { type: 'shipment.event_added'; shipmentId: string; eventId: string; status: string; occurredAt: string }
  | { type: 'return.created'; returnId: string; rmaNumber: string; orderId: string; occurredAt: string }
  | { type: 'return.status_changed'; returnId: string; from: string; to: string; occurredAt: string }
  | { type: 'return.refund_attached'; returnId: string; refundId: string; occurredAt: string }
  | { type: 'refund.created'; refundId: string; refundNumber: string; orderId: string; amount: number; currency: string; method: string; occurredAt: string }
  | { type: 'refund.status_changed'; refundId: string; from: string; to: string; occurredAt: string }
  | { type: 'invoice.created'; invoiceId: string; invoiceNumber: string; orderId: string; grandTotal: number; currency: string; occurredAt: string }
  | { type: 'invoice.status_changed'; invoiceId: string; from: string; to: string; occurredAt: string }
  | { type: 'invoice.payment_recorded'; invoiceId: string; amount: number; occurredAt: string }
  | { type: 'invoice.refund_recorded'; invoiceId: string; amount: number; occurredAt: string }

export function eventFromTracking(event: { id: string; type: string; occurredAt: string }, orderId: string): FulfillmentDomainEvent {
  return { type: 'tracking.event_added', orderId, eventId: event.id, eventType: event.type, occurredAt: event.occurredAt }
}

export function eventFromShipment(shipment: Shipment, created: boolean = true): FulfillmentDomainEvent {
  if (created) {
    return { type: 'shipment.created', shipmentId: shipment.id, orderId: shipment.orderId, carrier: shipment.carrier, trackingNumber: shipment.trackingNumber, occurredAt: shipment.createdAt }
  }
  const last = shipment.events[shipment.events.length - 1]
  return { type: 'shipment.event_added', shipmentId: shipment.id, eventId: last?.id ?? '', status: shipment.status, occurredAt: last?.occurredAt ?? shipment.updatedAt }
}

export function eventFromReturn(ret: Return, action: 'created' | 'status_changed' | 'refund_attached', from?: string): FulfillmentDomainEvent {
  if (action === 'created') {
    return { type: 'return.created', returnId: ret.id, rmaNumber: ret.rmaNumber, orderId: ret.orderId, occurredAt: ret.createdAt }
  }
  if (action === 'refund_attached' && ret.refundId) {
    return { type: 'return.refund_attached', returnId: ret.id, refundId: ret.refundId, occurredAt: ret.updatedAt }
  }
  return { type: 'return.status_changed', returnId: ret.id, from: from ?? '', to: ret.status, occurredAt: ret.updatedAt }
}

export function eventFromRefund(refund: FulfillmentRefund, action: 'created' | 'status_changed', from?: string): FulfillmentDomainEvent {
  if (action === 'created') {
    return { type: 'refund.created', refundId: refund.id, refundNumber: refund.refundNumber, orderId: refund.orderId, amount: refund.amount, currency: refund.currency, method: refund.method, occurredAt: refund.createdAt }
  }
  return { type: 'refund.status_changed', refundId: refund.id, from: from ?? '', to: refund.status, occurredAt: refund.updatedAt }
}

export function eventFromInvoice(invoice: Invoice, action: 'created' | 'status_changed' | 'payment' | 'refund', payload?: { from?: string; amount?: number }): FulfillmentDomainEvent {
  if (action === 'created') {
    return { type: 'invoice.created', invoiceId: invoice.id, invoiceNumber: invoice.invoiceNumber, orderId: invoice.orderId, grandTotal: invoice.grandTotal, currency: invoice.currency, occurredAt: invoice.createdAt }
  }
  if (action === 'payment' && payload?.amount !== undefined) {
    return { type: 'invoice.payment_recorded', invoiceId: invoice.id, amount: payload.amount, occurredAt: invoice.updatedAt }
  }
  if (action === 'refund' && payload?.amount !== undefined) {
    return { type: 'invoice.refund_recorded', invoiceId: invoice.id, amount: payload.amount, occurredAt: invoice.updatedAt }
  }
  return { type: 'invoice.status_changed', invoiceId: invoice.id, from: payload?.from ?? '', to: invoice.status, occurredAt: invoice.updatedAt }
}

export function deriveTrackingStatusFromShipments(shipments: Shipment[]): OrderTracking['status'] {
  if (shipments.length === 0) return 'processing'
  const all = shipments.every((s) => s.status === 'delivered')
  if (all) return 'delivered'
  const any = shipments.some((s) => s.status === 'delivered')
  if (any) return 'partially_shipped'
  const allLost = shipments.every((s) => s.status === 'lost')
  if (allLost) return 'on_hold'
  if (shipments.some((s) => s.status === 'out_for_delivery')) return 'out_for_delivery'
  if (shipments.some((s) => s.status === 'in_transit' || s.status === 'picked_up')) return 'shipped'
  return 'processing'
}
