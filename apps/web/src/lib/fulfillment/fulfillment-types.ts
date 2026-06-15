export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD'

export type OrderTrackingStatus =
  | 'pending'
  | 'confirmed'
  | 'processing'
  | 'partially_shipped'
  | 'shipped'
  | 'out_for_delivery'
  | 'delivered'
  | 'cancelled'
  | 'on_hold'
  | 'returned'
  | 'refunded'

export type TrackingEventType =
  | 'order_placed'
  | 'order_confirmed'
  | 'payment_captured'
  | 'preparing'
  | 'ready_to_ship'
  | 'shipped'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivery_attempted'
  | 'delivered'
  | 'delivery_exception'
  | 'picked_up'
  | 'returned_to_sender'
  | 'cancelled'
  | 'on_hold'
  | 'returned'
  | 'refunded'
  | 'note'
  | 'custom'

export type TrackingEventSource = 'system' | 'admin' | 'customer' | 'carrier' | 'webhook' | 'automation'

export interface TrackingEvent {
  id: string
  orderId: string
  type: TrackingEventType
  status: OrderTrackingStatus
  title: string
  description?: string
  location?: string
  occurredAt: string
  source: TrackingEventSource
  actorId?: string
  actorName?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface OrderTracking {
  orderId: string
  orderNumber: string
  status: OrderTrackingStatus
  currentLocation?: string | undefined
  estimatedDelivery?: string | undefined
  events: TrackingEvent[]
  carrier?: Carrier | undefined
  trackingNumber?: string | undefined
  createdAt: string
  updatedAt: string
  deliveredAt?: string | undefined
  cancelledAt?: string | undefined
}

export type Carrier =
  | 'ups'
  | 'fedex'
  | 'dhl'
  | 'usps'
  | 'jne'
  | 'jnt'
  | 'sicepat'
  | 'pos'
  | 'anteraja'
  | 'ninja'
  | 'other'

export type ShipmentStatus =
  | 'pending'
  | 'picked_up'
  | 'in_transit'
  | 'out_for_delivery'
  | 'delivered'
  | 'delivery_exception'
  | 'returned_to_sender'
  | 'lost'

export interface ShipmentAddress {
  name: string
  company?: string | undefined
  street1: string
  street2?: string | undefined
  city: string
  region: string
  postalCode: string
  countryCode: string
  phone?: string | undefined
  email?: string | undefined
  notes?: string | undefined
}

export interface ShipmentItem {
  productId: string
  variantId: string
  sku?: string | undefined
  name: string
  quantity: number
  weightGrams?: number | undefined
  unitPrice: number
  totalPrice: number
}

export interface ShipmentEvent {
  id: string
  shipmentId: string
  status: ShipmentStatus
  description: string
  location?: string | undefined
  occurredAt: string
  source: TrackingEventSource
  signedBy?: string | undefined
  metadata?: Record<string, string | number | boolean | undefined> | undefined
}

export interface Shipment {
  id: string
  orderId: string
  orderNumber: string
  carrier: Carrier
  carrierService?: string | undefined
  trackingNumber: string
  trackingUrl?: string | undefined
  status: ShipmentStatus
  origin: ShipmentAddress
  destination: ShipmentAddress
  items: ShipmentItem[]
  events: ShipmentEvent[]
  weightGrams?: number | undefined
  dimensions?: { lengthCm: number; widthCm: number; heightCm: number } | undefined
  declaredValue?: number | undefined
  insuranceAmount?: number | undefined
  shippingCost: number
  currency: Currency
  estimatedPickupAt?: string | undefined
  estimatedDeliveryAt?: string | undefined
  pickedUpAt?: string | undefined
  deliveredAt?: string | undefined
  labelUrl?: string | undefined
  metadata?: Record<string, string | number | boolean | undefined> | undefined
  createdAt: string
  updatedAt: string
}

export type ReturnReason =
  | 'defective'
  | 'damaged_in_transit'
  | 'wrong_item'
  | 'wrong_size'
  | 'not_as_described'
  | 'changed_mind'
  | 'better_price_found'
  | 'duplicate_order'
  | 'arrived_late'
  | 'no_longer_needed'
  | 'other'

export type ReturnCondition = 'new_unopened' | 'new_opened' | 'used_like_new' | 'used' | 'damaged' | 'missing_parts'

export type ReturnStatus =
  | 'requested'
  | 'awaiting_approval'
  | 'approved'
  | 'rejected'
  | 'shipped'
  | 'received'
  | 'inspecting'
  | 'awaiting_refund'
  | 'completed'
  | 'cancelled'

export type ReturnShippingMethod = 'customer_ship' | 'prepaid_label' | 'store_drop_off' | 'pickup_scheduled' | 'carrier_pickup'

export interface ReturnItem {
  productId: string
  variantId: string
  sku?: string | undefined
  name: string
  quantity: number
  unitPrice: number
  totalPrice: number
  reason: ReturnReason
  reasonNote?: string | undefined
  condition: ReturnCondition
  photos?: string[] | undefined
  resolvedQuantity?: number | undefined
  resolvedAmount?: number | undefined
}

export interface ReturnEvent {
  id: string
  returnId: string
  type:
    | 'created'
    | 'status_changed'
    | 'item_added'
    | 'item_removed'
    | 'note_added'
    | 'approved'
    | 'rejected'
    | 'shipped'
    | 'received'
    | 'inspecting'
    | 'refund_issued'
    | 'completed'
    | 'cancelled'
    | 'label_generated'
  fromStatus?: ReturnStatus | undefined
  toStatus?: ReturnStatus | undefined
  description: string
  actorId?: string | undefined
  actorName?: string | undefined
  occurredAt: string
  metadata?: Record<string, string | number | boolean | undefined> | undefined
}

export interface Return {
  id: string
  rmaNumber: string
  orderId: string
  orderNumber: string
  customerId: string
  customerEmail: string
  customerName?: string | undefined
  status: ReturnStatus
  primaryReason: ReturnReason
  items: ReturnItem[]
  totalItemValue: number
  refundableAmount: number
  restockingFee: number
  shippingRefund: number
  currency: Currency
  shippingMethod: ReturnShippingMethod
  customerNotes?: string | undefined
  adminNotes?: string | undefined
  carrier?: Carrier | undefined
  trackingNumber?: string | undefined
  prepaidLabelUrl?: string | undefined
  refundId?: string | undefined
  events: ReturnEvent[]
  receivedAt?: string | undefined
  inspectedAt?: string | undefined
  completedAt?: string | undefined
  cancelledAt?: string | undefined
  returnPolicyDays: number
  withinPolicy: boolean
  createdAt: string
  updatedAt: string
}

export type RefundMethod = 'original_payment' | 'store_credit' | 'manual_bank_transfer' | 'check' | 'cash'

export type RefundReasonCode =
  | 'duplicate'
  | 'fraudulent'
  | 'requested_by_customer'
  | 'expired_uncaptured_charge'
  | 'admin_adjustment'
  | 'return_approved'
  | 'goodwill'
  | 'pricing_error'
  | 'out_of_stock'
  | 'shipping_delay'
  | 'other'

export type RefundStatus = 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled' | 'requires_action'

export interface FulfillmentRefund {
  id: string
  refundNumber: string
  orderId: string
  orderNumber: string
  paymentIntentId?: string | undefined
  returnId?: string | undefined
  customerId: string
  customerEmail: string
  amount: number
  currency: Currency
  method: RefundMethod
  status: RefundStatus
  reason: RefundReasonCode
  description?: string | undefined
  issuedBy: string
  approvedBy?: string | undefined
  notes?: string | undefined
  failureReason?: string | undefined
  storeCreditCode?: string | undefined
  metadata?: Record<string, string | number | boolean | undefined> | undefined
  createdAt: string
  updatedAt: string
  settledAt?: string | undefined
  cancelledAt?: string | undefined
}

export type InvoiceStatus = 'draft' | 'issued' | 'sent' | 'partially_paid' | 'paid' | 'overdue' | 'void' | 'refunded'

export interface InvoiceLineItem {
  productId?: string | undefined
  variantId?: string | undefined
  sku?: string | undefined
  name: string
  description?: string | undefined
  quantity: number
  unitPrice: number
  totalPrice: number
  taxRate?: number | undefined
  taxAmount?: number | undefined
  discountAmount?: number | undefined
  metadata?: Record<string, string | number | boolean | undefined> | undefined
}

export interface InvoiceAddress {
  name: string
  company?: string | undefined
  street1: string
  street2?: string | undefined
  city: string
  region: string
  postalCode: string
  countryCode: string
  phone?: string | undefined
  email?: string | undefined
  taxId?: string | undefined
}

export interface InvoiceTax {
  label: string
  rate: number
  amount: number
  jurisdiction?: string | undefined
  taxId?: string | undefined
}

export interface Invoice {
  id: string
  invoiceNumber: string
  reference?: string | undefined
  orderId: string
  orderNumber: string
  customerId: string
  customerEmail: string
  status: InvoiceStatus
  currency: Currency
  items: InvoiceLineItem[]
  subtotal: number
  discountTotal: number
  shippingTotal: number
  taxTotal: number
  tipTotal: number
  grandTotal: number
  amountPaid: number
  amountRefunded: number
  amountDue: number
  taxes: InvoiceTax[]
  billingAddress: InvoiceAddress
  shippingAddress?: InvoiceAddress | undefined
  paymentTerms: string
  paymentTermsDays: number
  issuedAt?: string | undefined
  dueAt?: string | undefined
  sentAt?: string | undefined
  viewedAt?: string | undefined
  paidAt?: string | undefined
  voidedAt?: string | undefined
  refundedAt?: string | undefined
  notes?: string | undefined
  internalNotes?: string | undefined
  poNumber?: string | undefined
  metadata?: Record<string, string | number | boolean | undefined> | undefined
  createdAt: string
  updatedAt: string
}

export interface CreateTrackingEventInput {
  orderId: string
  type: TrackingEventType
  status: OrderTrackingStatus
  title: string
  description?: string
  location?: string
  occurredAt?: string
  source?: TrackingEventSource
  actorId?: string
  actorName?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateShipmentInput {
  orderId: string
  orderNumber: string
  carrier: Carrier
  carrierService?: string
  trackingNumber?: string
  origin: ShipmentAddress
  destination: ShipmentAddress
  items: ShipmentItem[]
  weightGrams?: number
  dimensions?: { lengthCm: number; widthCm: number; heightCm: number }
  declaredValue?: number
  insuranceAmount?: number
  shippingCost: number
  currency: Currency
  estimatedPickupAt?: string
  estimatedDeliveryAt?: string
  serviceLevel?: 'economy' | 'standard' | 'expedited' | 'overnight'
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateShipmentEventInput {
  status: ShipmentStatus
  description: string
  location?: string
  occurredAt?: string
  source?: TrackingEventSource
  signedBy?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateReturnInput {
  orderId: string
  orderNumber: string
  customerId: string
  customerEmail: string
  customerName?: string
  primaryReason: ReturnReason
  items: ReturnItem[]
  shippingMethod: ReturnShippingMethod
  customerNotes?: string
  returnPolicyDays?: number
}

export interface UpdateReturnInput {
  status?: ReturnStatus
  adminNotes?: string
  carrier?: Carrier
  trackingNumber?: string
  restockingFee?: number
  shippingRefund?: number
  resolvedItems?: Array<{ productId: string; variantId: string; resolvedQuantity: number; resolvedAmount: number }>
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateRefundInput {
  orderId: string
  orderNumber: string
  paymentIntentId?: string
  returnId?: string
  customerId: string
  customerEmail: string
  amount: number
  currency: Currency
  method: RefundMethod
  reason: RefundReasonCode
  description?: string
  issuedBy: string
  notes?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateInvoiceInput {
  orderId: string
  orderNumber: string
  customerId: string
  customerEmail: string
  items: InvoiceLineItem[]
  currency: Currency
  billingAddress: InvoiceAddress
  shippingAddress?: InvoiceAddress
  shippingTotal?: number
  discountTotal?: number
  tipTotal?: number
  taxes?: InvoiceTax[]
  paymentTermsDays?: number
  paymentTerms?: string
  notes?: string
  internalNotes?: string
  poNumber?: string
  reference?: string
  dueAt?: string
  status?: InvoiceStatus
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface FulfillmentResult<T> {
  ok: boolean
  data?: T
  error?: { code: string; message: string; param?: string }
}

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

export {}
