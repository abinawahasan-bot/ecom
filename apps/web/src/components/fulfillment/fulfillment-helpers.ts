import {
  formatAddress,
  formatCarrier,
  formatInvoiceStatus,
  formatRefundMethod,
  formatRefundReason,
  formatRefundStatus,
  formatReturnReason,
  formatReturnStatus,
  formatShipmentStatus,
  formatTrackingStatus,
  getInvoiceStatusTone,
  getRefundStatusTone,
  getReturnStatusTone,
  getShipmentStatusTone,
  getTrackingStatusTone,
} from '@/lib/fulfillment/fulfillment-helpers'
import type {
  FulfillmentRefund,
  Invoice,
  OrderTracking,
  Return,
  Shipment,
} from '@/lib/fulfillment/fulfillment-types'
import type {
  InvoiceView,
  OrderTrackingEventView,
  OrderTrackingView,
  RefundView,
  ReturnEventView,
  ReturnView,
  ShipmentEventView,
  ShipmentView,
} from './fulfillment-types'

export function toOrderTrackingView(tracking: OrderTracking): OrderTrackingView {
  return {
    orderId: tracking.orderId,
    orderNumber: tracking.orderNumber,
    status: tracking.status,
    statusLabel: formatTrackingStatus(tracking.status),
    statusTone: getTrackingStatusTone(tracking.status),
    ...(tracking.currentLocation !== undefined ? { currentLocation: tracking.currentLocation } : {}),
    ...(tracking.estimatedDelivery !== undefined ? { estimatedDelivery: tracking.estimatedDelivery } : {}),
    events: tracking.events.map<OrderTrackingEventView>((e) => ({
      id: e.id,
      type: e.type,
      title: e.title,
      ...(e.description !== undefined ? { description: e.description } : {}),
      ...(e.location !== undefined ? { location: e.location } : {}),
      occurredAt: e.occurredAt,
      source: e.source,
    })),
    ...(tracking.carrier !== undefined ? { carrier: tracking.carrier } : {}),
    ...(tracking.trackingNumber !== undefined ? { trackingNumber: tracking.trackingNumber } : {}),
    createdAt: tracking.createdAt,
    updatedAt: tracking.updatedAt,
  }
}

export function toShipmentView(shipment: Shipment): ShipmentView {
  return {
    id: shipment.id,
    orderId: shipment.orderId,
    orderNumber: shipment.orderNumber,
    carrier: shipment.carrier,
    carrierLabel: formatCarrier(shipment.carrier),
    ...(shipment.carrierService !== undefined ? { carrierService: shipment.carrierService } : {}),
    trackingNumber: shipment.trackingNumber,
    ...(shipment.trackingUrl !== undefined ? { trackingUrl: shipment.trackingUrl } : {}),
    status: shipment.status,
    statusLabel: formatShipmentStatus(shipment.status),
    statusTone: getShipmentStatusTone(shipment.status),
    originLabel: formatAddress(shipment.origin as Parameters<typeof formatAddress>[0]),
    destinationLabel: formatAddress(shipment.destination as Parameters<typeof formatAddress>[0]),
    itemCount: shipment.items.reduce((sum, it) => sum + it.quantity, 0),
    events: shipment.events.map<ShipmentEventView>((e) => ({
      id: e.id,
      status: e.status,
      statusLabel: formatShipmentStatus(e.status),
      description: e.description,
      ...(e.location !== undefined ? { location: e.location } : {}),
      occurredAt: e.occurredAt,
      ...(e.signedBy !== undefined ? { signedBy: e.signedBy } : {}),
    })),
    shippingCost: shipment.shippingCost,
    currency: shipment.currency,
    ...(shipment.pickedUpAt !== undefined ? { pickedUpAt: shipment.pickedUpAt } : {}),
    ...(shipment.deliveredAt !== undefined ? { deliveredAt: shipment.deliveredAt } : {}),
    ...(shipment.estimatedDeliveryAt !== undefined ? { estimatedDeliveryAt: shipment.estimatedDeliveryAt } : {}),
  }
}

export function toReturnView(ret: Return): ReturnView {
  return {
    id: ret.id,
    rmaNumber: ret.rmaNumber,
    orderId: ret.orderId,
    orderNumber: ret.orderNumber,
    status: ret.status,
    statusLabel: formatReturnStatus(ret.status),
    statusTone: getReturnStatusTone(ret.status),
    primaryReason: ret.primaryReason,
    primaryReasonLabel: formatReturnReason(ret.primaryReason),
    totalItemValue: ret.totalItemValue,
    refundableAmount: ret.refundableAmount,
    restockingFee: ret.restockingFee,
    shippingRefund: ret.shippingRefund,
    currency: ret.currency,
    itemCount: ret.items.reduce((sum, it) => sum + it.quantity, 0),
    withinPolicy: ret.withinPolicy,
    events: ret.events.map<ReturnEventView>((e) => ({
      id: e.id,
      type: e.type,
      description: e.description,
      ...(e.fromStatus !== undefined ? { fromStatus: e.fromStatus } : {}),
      ...(e.toStatus !== undefined ? { toStatus: e.toStatus } : {}),
      occurredAt: e.occurredAt,
      ...(e.actorName !== undefined ? { actorName: e.actorName } : {}),
    })),
    createdAt: ret.createdAt,
    updatedAt: ret.updatedAt,
  }
}

export function toRefundView(refund: FulfillmentRefund): RefundView {
  return {
    id: refund.id,
    refundNumber: refund.refundNumber,
    orderId: refund.orderId,
    orderNumber: refund.orderNumber,
    amount: refund.amount,
    currency: refund.currency,
    method: refund.method,
    methodLabel: formatRefundMethod(refund.method),
    status: refund.status,
    statusLabel: formatRefundStatus(refund.status),
    statusTone: getRefundStatusTone(refund.status),
    reason: refund.reason,
    reasonLabel: formatRefundReason(refund.reason),
    ...(refund.description !== undefined ? { description: refund.description } : {}),
    issuedBy: refund.issuedBy,
    createdAt: refund.createdAt,
    updatedAt: refund.updatedAt,
    ...(refund.settledAt !== undefined ? { settledAt: refund.settledAt } : {}),
    ...(refund.failureReason !== undefined ? { failureReason: refund.failureReason } : {}),
    ...(refund.returnId !== undefined ? { returnId: refund.returnId } : {}),
  }
}

export function toInvoiceView(invoice: Invoice): InvoiceView {
  return {
    id: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    orderId: invoice.orderId,
    orderNumber: invoice.orderNumber,
    customerEmail: invoice.customerEmail,
    status: invoice.status,
    statusLabel: formatInvoiceStatus(invoice.status),
    statusTone: getInvoiceStatusTone(invoice.status),
    currency: invoice.currency,
    subtotal: invoice.subtotal,
    discountTotal: invoice.discountTotal,
    shippingTotal: invoice.shippingTotal,
    taxTotal: invoice.taxTotal,
    tipTotal: invoice.tipTotal,
    grandTotal: invoice.grandTotal,
    amountPaid: invoice.amountPaid,
    amountRefunded: invoice.amountRefunded,
    amountDue: invoice.amountDue,
    itemCount: invoice.items.reduce((sum, it) => sum + it.quantity, 0),
    ...(invoice.issuedAt !== undefined ? { issuedAt: invoice.issuedAt } : {}),
    ...(invoice.dueAt !== undefined ? { dueAt: invoice.dueAt } : {}),
    ...(invoice.paidAt !== undefined ? { paidAt: invoice.paidAt } : {}),
    paymentTerms: invoice.paymentTerms,
  }
}

export { formatCurrencyAmount, formatDate, formatInvoiceStatus, formatRefundReason, formatRefundStatus, formatReturnReason, formatReturnStatus, formatShipmentStatus, formatTrackingStatus, formatCarrier, formatAddress } from '@/lib/fulfillment/fulfillment-helpers'
