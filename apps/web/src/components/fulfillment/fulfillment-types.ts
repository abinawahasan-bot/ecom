import type {
  Currency,
  FulfillmentRefund,
  Invoice,
  InvoiceStatus,
  OrderTracking,
  OrderTrackingStatus,
  Return,
  ReturnStatus,
  Shipment,
  ShipmentStatus,
} from '@/lib/fulfillment/fulfillment-types'

export interface OrderTrackingView {
  orderId: string
  orderNumber: string
  status: OrderTrackingStatus
  statusLabel: string
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  currentLocation?: string
  estimatedDelivery?: string
  events: OrderTrackingEventView[]
  carrier?: string
  trackingNumber?: string
  createdAt: string
  updatedAt: string
}

export interface OrderTrackingEventView {
  id: string
  type: string
  title: string
  description?: string
  location?: string
  occurredAt: string
  source: string
}

export interface ShipmentView {
  id: string
  orderId: string
  orderNumber: string
  carrier: string
  carrierLabel: string
  carrierService?: string
  trackingNumber: string
  trackingUrl?: string
  status: ShipmentStatus
  statusLabel: string
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  originLabel: string
  destinationLabel: string
  itemCount: number
  events: ShipmentEventView[]
  shippingCost: number
  currency: Currency
  pickedUpAt?: string
  deliveredAt?: string
  estimatedDeliveryAt?: string
}

export interface ShipmentEventView {
  id: string
  status: ShipmentStatus
  statusLabel: string
  description: string
  location?: string
  occurredAt: string
  signedBy?: string
}

export interface ReturnView {
  id: string
  rmaNumber: string
  orderId: string
  orderNumber: string
  status: ReturnStatus
  statusLabel: string
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  primaryReason: string
  primaryReasonLabel: string
  totalItemValue: number
  refundableAmount: number
  restockingFee: number
  shippingRefund: number
  currency: Currency
  itemCount: number
  withinPolicy: boolean
  events: ReturnEventView[]
  createdAt: string
  updatedAt: string
}

export interface ReturnEventView {
  id: string
  type: string
  description: string
  fromStatus?: string
  toStatus?: string
  occurredAt: string
  actorName?: string
}

export interface RefundView {
  id: string
  refundNumber: string
  orderId: string
  orderNumber: string
  amount: number
  currency: Currency
  method: string
  methodLabel: string
  status: string
  statusLabel: string
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  reason: string
  reasonLabel: string
  description?: string
  issuedBy: string
  createdAt: string
  updatedAt: string
  settledAt?: string
  failureReason?: string
  returnId?: string
}

export interface InvoiceView {
  id: string
  invoiceNumber: string
  orderId: string
  orderNumber: string
  customerEmail: string
  status: InvoiceStatus
  statusLabel: string
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  currency: Currency
  subtotal: number
  discountTotal: number
  shippingTotal: number
  taxTotal: number
  tipTotal: number
  grandTotal: number
  amountPaid: number
  amountRefunded: number
  amountDue: number
  itemCount: number
  issuedAt?: string
  dueAt?: string
  paidAt?: string
  paymentTerms: string
}

export type ReturnStep = 'select-items' | 'choose-reason' | 'shipping' | 'review' | 'submitted'

export interface FulfillmentTab {
  id: 'tracking' | 'shipments' | 'returns' | 'refunds' | 'invoices'
  label: string
  count: number
}

export interface FulfillmentState {
  orderId: string
  orderNumber: string
  tracking: OrderTrackingView | null
  shipments: ShipmentView[]
  returns: ReturnView[]
  refunds: RefundView[]
  invoices: InvoiceView[]
  activeTab: FulfillmentTab['id']
  returnStep: ReturnStep
  selectedReturnId: string | null
  selectedShipmentId: string | null
  selectedInvoiceId: string | null
  isLoading: boolean
  error: string | null
}

export type FulfillmentAction =
  | { type: 'SET_TRACKING'; tracking: OrderTracking | null }
  | { type: 'SET_SHIPMENTS'; shipments: Shipment[] }
  | { type: 'SET_RETURNS'; returns: Return[] }
  | { type: 'SET_REFUNDS'; refunds: FulfillmentRefund[] }
  | { type: 'SET_INVOICES'; invoices: Invoice[] }
  | { type: 'SET_ACTIVE_TAB'; tab: FulfillmentTab['id'] }
  | { type: 'SET_RETURN_STEP'; step: ReturnStep }
  | { type: 'SET_SELECTED_RETURN'; id: string | null }
  | { type: 'SET_SELECTED_SHIPMENT'; id: string | null }
  | { type: 'SET_SELECTED_INVOICE'; id: string | null }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'RESET'; orderId: string; orderNumber: string }
