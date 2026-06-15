import type {
  FulfillmentRefund,
  Invoice,
  OrderTracking,
  Return,
  Shipment,
} from './fulfillment-types'

export interface FulfillmentStore {
  tracking: Map<string, OrderTracking>
  shipments: Map<string, Shipment>
  returns: Map<string, Return>
  refunds: Map<string, FulfillmentRefund>
  invoices: Map<string, Invoice>
  rmaSequence: number
  refundSequence: number
  invoiceSequence: number
  events: Array<{ id: string; type: string; payload: unknown; occurredAt: string }>
}

export function createFulfillmentStore(): FulfillmentStore {
  return {
    tracking: new Map(),
    shipments: new Map(),
    returns: new Map(),
    refunds: new Map(),
    invoices: new Map(),
    rmaSequence: 0,
    refundSequence: 0,
    invoiceSequence: 0,
    events: [],
  }
}

export function getOrCreateTracking(
  store: FulfillmentStore,
  orderId: string,
  orderNumber: string,
): OrderTracking {
  const existing = store.tracking.get(orderId)
  if (existing) return existing
  const now = new Date().toISOString()
  const tracking: OrderTracking = {
    orderId,
    orderNumber,
    status: 'pending',
    events: [],
    createdAt: now,
    updatedAt: now,
  }
  store.tracking.set(orderId, tracking)
  return tracking
}

export function getOrCreateInvoice(store: FulfillmentStore, invoiceId: string): Invoice | null {
  return store.invoices.get(invoiceId) ?? null
}

export function getOrCreateReturn(store: FulfillmentStore, returnId: string): Return | null {
  return store.returns.get(returnId) ?? null
}

export function getOrCreateRefund(store: FulfillmentStore, refundId: string): FulfillmentRefund | null {
  return store.refunds.get(refundId) ?? null
}

export function getOrCreateShipment(store: FulfillmentStore, shipmentId: string): Shipment | null {
  return store.shipments.get(shipmentId) ?? null
}

export function listTrackingByOrderId(store: FulfillmentStore, orderId: string): OrderTracking[] {
  const found = store.tracking.get(orderId)
  return found ? [found] : []
}

export function listShipmentsByOrderId(store: FulfillmentStore, orderId: string): Shipment[] {
  return Array.from(store.shipments.values()).filter((s) => s.orderId === orderId)
}

export function listReturnsByOrderId(store: FulfillmentStore, orderId: string): Return[] {
  return Array.from(store.returns.values()).filter((r) => r.orderId === orderId)
}

export function listRefundsByOrderId(store: FulfillmentStore, orderId: string): FulfillmentRefund[] {
  return Array.from(store.refunds.values()).filter((r) => r.orderId === orderId)
}

export function listInvoicesByOrderId(store: FulfillmentStore, orderId: string): Invoice[] {
  return Array.from(store.invoices.values()).filter((i) => i.orderId === orderId)
}

export function appendFulfillmentEvent(
  store: FulfillmentStore,
  type: string,
  payload: unknown,
): string {
  const id = `evt_${Math.random().toString(36).slice(2, 14)}`
  store.events.push({ id, type, payload, occurredAt: new Date().toISOString() })
  return id
}

export function nextRmaSequence(store: FulfillmentStore): number {
  store.rmaSequence += 1
  return store.rmaSequence
}

export function nextRefundSequence(store: FulfillmentStore): number {
  store.refundSequence += 1
  return store.refundSequence
}

export function nextInvoiceSequence(store: FulfillmentStore): number {
  store.invoiceSequence += 1
  return store.invoiceSequence
}
