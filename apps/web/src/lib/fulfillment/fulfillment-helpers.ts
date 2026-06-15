import { randomBytes, randomUUID } from 'node:crypto'
import type {
  Carrier,
  Currency,
  FulfillmentResult,
  InvoiceStatus,
  OrderTrackingStatus,
  RefundMethod,
  RefundReasonCode,
  RefundStatus,
  ReturnCondition,
  ReturnReason,
  ReturnStatus,
  ShipmentStatus,
  TrackingEventSource,
  TrackingEventType,
} from './fulfillment-types'

export function generateId(prefix: string): string {
  return `${prefix}_${randomBytes(8).toString('hex')}`
}

export function generateTrackingNumber(carrier: Carrier): string {
  const random = randomBytes(8).toString('hex').toUpperCase()
  const carrierCode = carrier.slice(0, 3).toUpperCase()
  return `${carrierCode}${random}`
}

export function generateRmaNumber(sequence: number): string {
  const year = new Date().getUTCFullYear()
  const padded = sequence.toString().padStart(6, '0')
  return `RMA-${year}-${padded}`
}

export function generateRefundNumber(sequence: number): string {
  const year = new Date().getUTCFullYear()
  const padded = sequence.toString().padStart(6, '0')
  return `REF-${year}-${padded}`
}

export function generateInvoiceNumber(sequence: number, prefix = 'INV'): string {
  const year = new Date().getUTCFullYear()
  const padded = sequence.toString().padStart(6, '0')
  return `${prefix}-${year}-${padded}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function addDays(iso: string, days: number): string {
  const d = new Date(iso)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString()
}

export function daysBetween(fromIso: string, toIso: string): number {
  const a = new Date(fromIso).getTime()
  const b = new Date(toIso).getTime()
  return Math.floor((b - a) / (1000 * 60 * 60 * 24))
}

export function isValidCurrency(value: unknown): value is Currency {
  return typeof value === 'string' && /^[A-Z]{3}$/.test(value)
}

export function isValidEmail(value: unknown): value is string {
  return typeof value === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)
}

export function isValidCountryCode(value: unknown): value is string {
  return typeof value === 'string' && /^[A-Z]{2}$/.test(value)
}

export function isValidPostalCode(value: unknown): boolean {
  return typeof value === 'string' && value.length >= 2 && value.length <= 12
}

export function ok<T>(data: T): FulfillmentResult<T> {
  return { ok: true, data }
}

export function err<T = never>(code: string, message: string, param?: string): FulfillmentResult<T> {
  const out: { ok: false; error: { code: string; message: string; param?: string } } = {
    ok: false,
    error: param !== undefined ? { code, message, param } : { code, message },
  }
  return out as FulfillmentResult<T>
}

const TRACKING_STATUS_TONES: Record<OrderTrackingStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  pending: 'neutral',
  confirmed: 'info',
  processing: 'info',
  partially_shipped: 'info',
  shipped: 'info',
  out_for_delivery: 'info',
  delivered: 'success',
  cancelled: 'neutral',
  on_hold: 'warning',
  returned: 'warning',
  refunded: 'danger',
}

const TRACKING_STATUS_LABELS: Record<OrderTrackingStatus, string> = {
  pending: 'Pending',
  confirmed: 'Confirmed',
  processing: 'Processing',
  partially_shipped: 'Partially Shipped',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  on_hold: 'On Hold',
  returned: 'Returned',
  refunded: 'Refunded',
}

const SHIPMENT_STATUS_TONES: Record<ShipmentStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  pending: 'neutral',
  picked_up: 'info',
  in_transit: 'info',
  out_for_delivery: 'info',
  delivered: 'success',
  delivery_exception: 'warning',
  returned_to_sender: 'warning',
  lost: 'danger',
}

const SHIPMENT_STATUS_LABELS: Record<ShipmentStatus, string> = {
  pending: 'Pending',
  picked_up: 'Picked Up',
  in_transit: 'In Transit',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  delivery_exception: 'Delivery Exception',
  returned_to_sender: 'Returned to Sender',
  lost: 'Lost',
}

const RETURN_STATUS_TONES: Record<ReturnStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  requested: 'neutral',
  awaiting_approval: 'warning',
  approved: 'info',
  rejected: 'danger',
  shipped: 'info',
  received: 'info',
  inspecting: 'info',
  awaiting_refund: 'info',
  completed: 'success',
  cancelled: 'neutral',
}

const RETURN_STATUS_LABELS: Record<ReturnStatus, string> = {
  requested: 'Requested',
  awaiting_approval: 'Awaiting Approval',
  approved: 'Approved',
  rejected: 'Rejected',
  shipped: 'Shipped',
  received: 'Received',
  inspecting: 'Inspecting',
  awaiting_refund: 'Awaiting Refund',
  completed: 'Completed',
  cancelled: 'Cancelled',
}

const REFUND_STATUS_TONES: Record<RefundStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  pending: 'neutral',
  processing: 'info',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'neutral',
  requires_action: 'warning',
}

const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  pending: 'Pending',
  processing: 'Processing',
  succeeded: 'Succeeded',
  failed: 'Failed',
  cancelled: 'Cancelled',
  requires_action: 'Requires Action',
}

const INVOICE_STATUS_TONES: Record<InvoiceStatus, 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
  draft: 'neutral',
  issued: 'info',
  sent: 'info',
  partially_paid: 'warning',
  paid: 'success',
  overdue: 'danger',
  void: 'neutral',
  refunded: 'warning',
}

const INVOICE_STATUS_LABELS: Record<InvoiceStatus, string> = {
  draft: 'Draft',
  issued: 'Issued',
  sent: 'Sent',
  partially_paid: 'Partially Paid',
  paid: 'Paid',
  overdue: 'Overdue',
  void: 'Void',
  refunded: 'Refunded',
}

const RETURN_REASON_LABELS: Record<ReturnReason, string> = {
  defective: 'Defective',
  damaged_in_transit: 'Damaged in transit',
  wrong_item: 'Wrong item received',
  wrong_size: 'Wrong size',
  not_as_described: 'Not as described',
  changed_mind: 'Changed my mind',
  better_price_found: 'Found a better price',
  duplicate_order: 'Duplicate order',
  arrived_late: 'Arrived too late',
  no_longer_needed: 'No longer needed',
  other: 'Other',
}

const REFUND_REASON_LABELS: Record<RefundReasonCode, string> = {
  duplicate: 'Duplicate charge',
  fraudulent: 'Fraudulent transaction',
  requested_by_customer: 'Requested by customer',
  expired_uncaptured_charge: 'Expired uncaptured charge',
  admin_adjustment: 'Admin adjustment',
  return_approved: 'Return approved',
  goodwill: 'Goodwill',
  pricing_error: 'Pricing error',
  out_of_stock: 'Out of stock',
  shipping_delay: 'Shipping delay',
  other: 'Other',
}

const REFUND_METHOD_LABELS: Record<RefundMethod, string> = {
  original_payment: 'Original payment method',
  store_credit: 'Store credit',
  manual_bank_transfer: 'Bank transfer',
  check: 'Check',
  cash: 'Cash',
}

const RETURN_CONDITION_LABELS: Record<ReturnCondition, string> = {
  new_unopened: 'New / Unopened',
  new_opened: 'New / Opened',
  used_like_new: 'Used (like new)',
  used: 'Used',
  damaged: 'Damaged',
  missing_parts: 'Missing parts',
}

const CARRIER_LABELS: Record<Carrier, string> = {
  ups: 'UPS',
  fedex: 'FedEx',
  dhl: 'DHL',
  usps: 'USPS',
  jne: 'JNE',
  jnt: 'J&T Express',
  sicepat: 'SiCepat',
  pos: 'Pos Indonesia',
  anteraja: 'AnterAja',
  ninja: 'Ninja Xpress',
  other: 'Other',
}

const EVENT_TYPE_LABELS: Record<TrackingEventType, string> = {
  order_placed: 'Order placed',
  order_confirmed: 'Order confirmed',
  payment_captured: 'Payment captured',
  preparing: 'Preparing for shipment',
  ready_to_ship: 'Ready to ship',
  shipped: 'Shipped',
  in_transit: 'In transit',
  out_for_delivery: 'Out for delivery',
  delivery_attempted: 'Delivery attempted',
  delivered: 'Delivered',
  delivery_exception: 'Delivery exception',
  picked_up: 'Picked up by carrier',
  returned_to_sender: 'Returned to sender',
  cancelled: 'Cancelled',
  on_hold: 'On hold',
  returned: 'Returned',
  refunded: 'Refunded',
  note: 'Note',
  custom: 'Custom event',
}

const SOURCE_LABELS: Record<TrackingEventSource, string> = {
  system: 'System',
  admin: 'Admin',
  customer: 'Customer',
  carrier: 'Carrier',
  webhook: 'Webhook',
  automation: 'Automation',
}

export function getTrackingStatusTone(status: OrderTrackingStatus): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  return TRACKING_STATUS_TONES[status]
}
export function formatTrackingStatus(status: OrderTrackingStatus): string {
  return TRACKING_STATUS_LABELS[status]
}
export function getShipmentStatusTone(status: ShipmentStatus): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  return SHIPMENT_STATUS_TONES[status]
}
export function formatShipmentStatus(status: ShipmentStatus): string {
  return SHIPMENT_STATUS_LABELS[status]
}
export function getReturnStatusTone(status: ReturnStatus): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  return RETURN_STATUS_TONES[status]
}
export function formatReturnStatus(status: ReturnStatus): string {
  return RETURN_STATUS_LABELS[status]
}
export function getRefundStatusTone(status: RefundStatus): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  return REFUND_STATUS_TONES[status]
}
export function formatRefundStatus(status: RefundStatus): string {
  return REFUND_STATUS_LABELS[status]
}
export function getInvoiceStatusTone(status: InvoiceStatus): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  return INVOICE_STATUS_TONES[status]
}
export function formatInvoiceStatus(status: InvoiceStatus): string {
  return INVOICE_STATUS_LABELS[status]
}
export function formatReturnReason(reason: ReturnReason): string {
  return RETURN_REASON_LABELS[reason]
}
export function formatRefundReason(reason: RefundReasonCode): string {
  return REFUND_REASON_LABELS[reason]
}
export function formatRefundMethod(method: RefundMethod): string {
  return REFUND_METHOD_LABELS[method]
}
export function formatReturnCondition(condition: ReturnCondition): string {
  return RETURN_CONDITION_LABELS[condition]
}
export function formatCarrier(carrier: Carrier): string {
  return CARRIER_LABELS[carrier]
}
export function formatEventType(type: TrackingEventType): string {
  return EVENT_TYPE_LABELS[type]
}
export function formatSource(source: TrackingEventSource): string {
  return SOURCE_LABELS[source]
}

export function formatCurrencyAmount(amount: number, currency: Currency): string {
  const zeroDecimal = currency === 'JPY' || currency === 'IDR'
  const value = zeroDecimal ? Math.round(amount) : amount / 100
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: zeroDecimal ? 0 : 2 }).format(value)
  } catch {
    return `${value.toFixed(zeroDecimal ? 0 : 2)} ${currency}`
  }
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatDateOnly(iso: string | undefined): string {
  if (!iso) return '—'
  try {
    return new Intl.DateTimeFormat('en-US', { dateStyle: 'medium' }).format(new Date(iso))
  } catch {
    return iso
  }
}

export function formatAddress(address: { name: string; street1: string; street2?: string; city: string; region: string; postalCode: string; countryCode: string }): string {
  const lines = [address.street1]
  if (address.street2) lines.push(address.street2)
  lines.push(`${address.city}, ${address.region} ${address.postalCode}`)
  lines.push(address.countryCode)
  return [address.name, ...lines].join(' · ')
}

export function isShipmentTerminal(status: ShipmentStatus): boolean {
  return status === 'delivered' || status === 'returned_to_sender' || status === 'lost'
}

export function isReturnTerminal(status: ReturnStatus): boolean {
  return status === 'completed' || status === 'cancelled' || status === 'rejected'
}

export function isRefundTerminal(status: RefundStatus): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled'
}

export function isInvoiceTerminal(status: InvoiceStatus): boolean {
  return status === 'paid' || status === 'void' || status === 'refunded'
}

export function generateNewUuid(): string {
  return randomUUID()
}
