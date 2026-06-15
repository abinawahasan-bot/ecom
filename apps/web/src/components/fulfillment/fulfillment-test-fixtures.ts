import type {
  FulfillmentRefund,
  Invoice,
  OrderTracking,
  Return,
  ReturnEvent,
  ReturnItem,
  Shipment,
  ShipmentAddress,
  ShipmentEvent,
  ShipmentItem,
  TrackingEvent,
} from '@/lib/fulfillment/fulfillment-types'

const NOW = '2025-01-01T00:00:00Z'

const DEFAULT_ORIGIN: ShipmentAddress = {
  name: 'MERIDIAN Warehouse',
  street1: '100 Logistics Way',
  city: 'Newark',
  region: 'NJ',
  postalCode: '07102',
  countryCode: 'US',
}

const DEFAULT_DESTINATION: ShipmentAddress = {
  name: 'Jane Doe',
  street1: '456 Park Avenue',
  city: 'New York',
  region: 'NY',
  postalCode: '10022',
  countryCode: 'US',
}

const DEFAULT_SHIPMENT_ITEMS: ShipmentItem[] = [
  {
    productId: 'prod-1',
    variantId: 'var-1',
    sku: 'MW-SWT-001',
    name: 'MERIDIAN Wool Sweater',
    quantity: 1,
    unitPrice: 18000,
    totalPrice: 18000,
  },
  {
    productId: 'prod-2',
    variantId: 'var-2',
    sku: 'MC-TEE-002',
    name: 'MERIDIAN Cotton Tee',
    quantity: 2,
    unitPrice: 4500,
    totalPrice: 9000,
  },
]

export function buildTrackingEvent(overrides: Partial<TrackingEvent> = {}): TrackingEvent {
  return {
    id: 'te-1',
    orderId: 'order-1',
    type: 'shipped',
    status: 'shipped',
    title: 'Shipped',
    occurredAt: NOW,
    source: 'system',
    ...overrides,
  }
}

export function buildTracking(overrides: Partial<OrderTracking> = {}): OrderTracking {
  return {
    orderId: 'order-1',
    orderNumber: 'ORD-2025-001',
    status: 'pending',
    events: [],
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildShipmentEvent(overrides: Partial<ShipmentEvent> = {}): ShipmentEvent {
  return {
    id: 'se-1',
    shipmentId: 'shp-1',
    status: 'picked_up',
    description: 'Picked up by carrier',
    occurredAt: NOW,
    source: 'carrier',
    ...overrides,
  }
}

export function buildShipment(overrides: Partial<Shipment> = {}): Shipment {
  return {
    id: 'shp-1',
    orderId: 'order-1',
    orderNumber: 'ORD-2025-001',
    carrier: 'ups',
    trackingNumber: '1Z999AA10123456784',
    status: 'pending',
    origin: DEFAULT_ORIGIN,
    destination: DEFAULT_DESTINATION,
    items: DEFAULT_SHIPMENT_ITEMS,
    events: [],
    shippingCost: 1200,
    currency: 'USD',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildReturnEvent(overrides: Partial<ReturnEvent> = {}): ReturnEvent {
  return {
    id: 're-1',
    returnId: 'ret-1',
    type: 'created',
    description: 'Return request created',
    occurredAt: NOW,
    ...overrides,
  }
}

const DEFAULT_RETURN_ITEMS: ReturnItem[] = [
  {
    productId: 'prod-1',
    variantId: 'var-1',
    sku: 'MW-SWT-001',
    name: 'MERIDIAN Wool Sweater',
    quantity: 1,
    unitPrice: 18000,
    totalPrice: 18000,
    reason: 'damaged_in_transit',
    condition: 'damaged',
  },
]

export function buildReturn(overrides: Partial<Return> = {}): Return {
  return {
    id: 'ret-1',
    rmaNumber: 'RMA-2025-001',
    orderId: 'order-1',
    orderNumber: 'ORD-2025-001',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    status: 'requested',
    primaryReason: 'damaged_in_transit',
    items: DEFAULT_RETURN_ITEMS,
    totalItemValue: 18000,
    refundableAmount: 18000,
    restockingFee: 0,
    shippingRefund: 0,
    currency: 'USD',
    shippingMethod: 'customer_ship',
    events: [],
    returnPolicyDays: 30,
    withinPolicy: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildRefund(overrides: Partial<FulfillmentRefund> = {}): FulfillmentRefund {
  return {
    id: 'rf-1',
    refundNumber: 'RF-2025-001',
    orderId: 'order-1',
    orderNumber: 'ORD-2025-001',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    amount: 5000,
    currency: 'USD',
    method: 'original_payment',
    status: 'pending',
    reason: 'requested_by_customer',
    issuedBy: 'admin-1',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildInvoice(overrides: Partial<Invoice> = {}): Invoice {
  return {
    id: 'inv-1',
    invoiceNumber: 'INV-2025-001',
    orderId: 'order-1',
    orderNumber: 'ORD-2025-001',
    customerId: 'cust-1',
    customerEmail: '[email protected]',
    status: 'issued',
    currency: 'USD',
    items: [
      {
        productId: 'prod-1',
        variantId: 'var-1',
        name: 'MERIDIAN Wool Sweater',
        quantity: 1,
        unitPrice: 18000,
        totalPrice: 18000,
      },
      {
        productId: 'prod-2',
        variantId: 'var-2',
        name: 'MERIDIAN Cotton Tee',
        quantity: 2,
        unitPrice: 4500,
        totalPrice: 9000,
      },
    ],
    subtotal: 27000,
    discountTotal: 0,
    shippingTotal: 500,
    taxTotal: 2160,
    tipTotal: 0,
    grandTotal: 29660,
    amountPaid: 0,
    amountRefunded: 0,
    amountDue: 29660,
    taxes: [
      { label: 'Sales Tax', rate: 0.08, amount: 2160 },
    ],
    billingAddress: {
      name: 'Jane Doe',
      street1: '456 Park Avenue',
      city: 'New York',
      region: 'NY',
      postalCode: '10022',
      countryCode: 'US',
    },
    paymentTerms: 'Net 30',
    paymentTermsDays: 30,
    issuedAt: NOW,
    dueAt: '2025-01-31T00:00:00Z',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}
