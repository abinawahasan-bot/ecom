import type {
  Carrier,
  Currency,
  Invoice,
  InvoiceStatus,
  OrderTrackingStatus,
  RefundMethod,
  RefundReasonCode,
  ReturnCondition,
  ReturnReason,
  ReturnShippingMethod,
  ReturnStatus,
  ShipmentStatus,
  TrackingEventType,
} from '@/lib/fulfillment/fulfillment-types'

export const SAMPLE_CURRENCY: Currency = 'USD'

export const SAMPLE_CARRIERS: Array<{ value: Carrier; label: string }> = [
  { value: 'ups', label: 'UPS' },
  { value: 'fedex', label: 'FedEx' },
  { value: 'dhl', label: 'DHL' },
  { value: 'usps', label: 'USPS' },
  { value: 'jne', label: 'JNE' },
  { value: 'jnt', label: 'J&T Express' },
  { value: 'sicepat', label: 'SiCepat' },
  { value: 'pos', label: 'Pos Indonesia' },
  { value: 'anteraja', label: 'AnterAja' },
  { value: 'ninja', label: 'Ninja Xpress' },
  { value: 'other', label: 'Other' },
]

export const SAMPLE_TRACKING_STATUSES: Array<{ value: OrderTrackingStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'confirmed', label: 'Confirmed' },
  { value: 'processing', label: 'Processing' },
  { value: 'partially_shipped', label: 'Partially Shipped' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'on_hold', label: 'On Hold' },
  { value: 'returned', label: 'Returned' },
  { value: 'refunded', label: 'Refunded' },
]

export const SAMPLE_TRACKING_EVENT_TYPES: Array<{ value: TrackingEventType; label: string }> = [
  { value: 'order_placed', label: 'Order placed' },
  { value: 'order_confirmed', label: 'Order confirmed' },
  { value: 'payment_captured', label: 'Payment captured' },
  { value: 'preparing', label: 'Preparing' },
  { value: 'ready_to_ship', label: 'Ready to ship' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'in_transit', label: 'In transit' },
  { value: 'out_for_delivery', label: 'Out for delivery' },
  { value: 'delivery_attempted', label: 'Delivery attempted' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'delivery_exception', label: 'Delivery exception' },
  { value: 'returned_to_sender', label: 'Returned to sender' },
  { value: 'cancelled', label: 'Cancelled' },
  { value: 'on_hold', label: 'On hold' },
  { value: 'returned', label: 'Returned' },
  { value: 'refunded', label: 'Refunded' },
  { value: 'note', label: 'Note' },
  { value: 'custom', label: 'Custom event' },
]

export const SAMPLE_SHIPMENT_STATUSES: Array<{ value: ShipmentStatus; label: string }> = [
  { value: 'pending', label: 'Pending' },
  { value: 'picked_up', label: 'Picked Up' },
  { value: 'in_transit', label: 'In Transit' },
  { value: 'out_for_delivery', label: 'Out for Delivery' },
  { value: 'delivered', label: 'Delivered' },
  { value: 'delivery_exception', label: 'Delivery Exception' },
  { value: 'returned_to_sender', label: 'Returned to Sender' },
  { value: 'lost', label: 'Lost' },
]

export const SAMPLE_RETURN_REASONS: Array<{ value: ReturnReason; label: string }> = [
  { value: 'defective', label: 'Defective' },
  { value: 'damaged_in_transit', label: 'Damaged in transit' },
  { value: 'wrong_item', label: 'Wrong item received' },
  { value: 'wrong_size', label: 'Wrong size' },
  { value: 'not_as_described', label: 'Not as described' },
  { value: 'changed_mind', label: 'Changed my mind' },
  { value: 'better_price_found', label: 'Found a better price' },
  { value: 'duplicate_order', label: 'Duplicate order' },
  { value: 'arrived_late', label: 'Arrived too late' },
  { value: 'no_longer_needed', label: 'No longer needed' },
  { value: 'other', label: 'Other' },
]

export const SAMPLE_RETURN_CONDITIONS: Array<{ value: ReturnCondition; label: string }> = [
  { value: 'new_unopened', label: 'New / Unopened' },
  { value: 'new_opened', label: 'New / Opened' },
  { value: 'used_like_new', label: 'Used (like new)' },
  { value: 'used', label: 'Used' },
  { value: 'damaged', label: 'Damaged' },
  { value: 'missing_parts', label: 'Missing parts' },
]

export const SAMPLE_SHIPPING_METHODS: Array<{ value: ReturnShippingMethod; label: string; description: string }> = [
  { value: 'prepaid_label', label: 'Prepaid shipping label', description: 'We email you a label to print and attach' },
  { value: 'customer_ship', label: 'Ship with my own carrier', description: 'Reimburse up to the original shipping cost' },
  { value: 'store_drop_off', label: 'Drop off at a store', description: 'Bring the item to one of our locations' },
  { value: 'carrier_pickup', label: 'Carrier pickup', description: 'A carrier collects from your address' },
  { value: 'pickup_scheduled', label: 'Schedule a pickup', description: 'We arrange a courier pickup' },
]

export const SAMPLE_RETURN_STATUSES: Array<{ value: ReturnStatus; label: string }> = [
  { value: 'requested', label: 'Requested' },
  { value: 'awaiting_approval', label: 'Awaiting Approval' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
  { value: 'shipped', label: 'Shipped' },
  { value: 'received', label: 'Received' },
  { value: 'inspecting', label: 'Inspecting' },
  { value: 'awaiting_refund', label: 'Awaiting Refund' },
  { value: 'completed', label: 'Completed' },
  { value: 'cancelled', label: 'Cancelled' },
]

export const SAMPLE_REFUND_METHODS: Array<{ value: RefundMethod; label: string }> = [
  { value: 'original_payment', label: 'Original payment method' },
  { value: 'store_credit', label: 'Store credit' },
  { value: 'manual_bank_transfer', label: 'Bank transfer' },
  { value: 'check', label: 'Check' },
  { value: 'cash', label: 'Cash' },
]

export const SAMPLE_REFUND_REASONS: Array<{ value: RefundReasonCode; label: string }> = [
  { value: 'duplicate', label: 'Duplicate charge' },
  { value: 'fraudulent', label: 'Fraudulent transaction' },
  { value: 'requested_by_customer', label: 'Requested by customer' },
  { value: 'admin_adjustment', label: 'Admin adjustment' },
  { value: 'return_approved', label: 'Return approved' },
  { value: 'goodwill', label: 'Goodwill' },
  { value: 'pricing_error', label: 'Pricing error' },
  { value: 'out_of_stock', label: 'Out of stock' },
  { value: 'shipping_delay', label: 'Shipping delay' },
  { value: 'other', label: 'Other' },
]

export const SAMPLE_INVOICE_STATUSES: Array<{ value: InvoiceStatus; label: string }> = [
  { value: 'draft', label: 'Draft' },
  { value: 'issued', label: 'Issued' },
  { value: 'sent', label: 'Sent' },
  { value: 'partially_paid', label: 'Partially Paid' },
  { value: 'paid', label: 'Paid' },
  { value: 'overdue', label: 'Overdue' },
  { value: 'void', label: 'Void' },
  { value: 'refunded', label: 'Refunded' },
]

export const SAMPLE_INVOICE_PAYMENT_TERMS = [
  { value: '0', label: 'Due on receipt' },
  { value: '7', label: 'Net 7' },
  { value: '15', label: 'Net 15' },
  { value: '30', label: 'Net 30' },
  { value: '60', label: 'Net 60' },
  { value: '90', label: 'Net 90' },
]

export const SAMPLE_TRACKING_EVENT: { orderId: string; orderNumber: string; status: OrderTrackingStatus; currentLocation?: string } = {
  orderId: 'ord_1',
  orderNumber: 'ORD-2025-001',
  status: 'shipped',
  currentLocation: 'Memphis, TN',
}

export const SAMPLE_SHIPMENT: {
  orderId: string
  orderNumber: string
  carrier: Carrier
  trackingNumber: string
  originName: string
  destinationName: string
  status: ShipmentStatus
  items: Array<{ name: string; quantity: number }>
} = {
  orderId: 'ord_1',
  orderNumber: 'ORD-2025-001',
  carrier: 'ups',
  trackingNumber: '1Z999AA10123456784',
  originName: 'Warehouse · NJ',
  destinationName: 'Jane Doe · Brooklyn, NY',
  status: 'in_transit',
  items: [{ name: 'MERIDIAN Wool Sweater', quantity: 1 }, { name: 'MERIDIAN Cotton Tee', quantity: 2 }],
}

export const SAMPLE_INVOICE: Pick<Invoice, 'currency' | 'items' | 'billingAddress'> = {
  currency: 'USD',
  items: [
    { name: 'MERIDIAN Wool Sweater', quantity: 1, unitPrice: 18000, totalPrice: 18000 },
    { name: 'MERIDIAN Cotton Tee', quantity: 2, unitPrice: 4500, totalPrice: 9000 },
  ],
  billingAddress: {
    name: 'Jane Doe',
    street1: '456 Park Avenue',
    city: 'New York',
    region: 'NY',
    postalCode: '10022',
    countryCode: 'US',
  },
}
