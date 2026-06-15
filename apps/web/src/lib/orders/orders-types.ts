export type OrderStatus = 'cart' | 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' | 'returned'
export type OrderPaymentStatus = 'unpaid' | 'authorized' | 'paid' | 'partially_refunded' | 'refunded' | 'failed'
export type OrderFulfillmentStatus = 'unfulfilled' | 'partially_fulfilled' | 'fulfilled' | 'returned'
export type OrderItemReason = 'purchase' | 'gift' | 'replacement' | 'sample' | 'subscription'
export type OrderTimelineKind = 'created' | 'confirmed' | 'payment_captured' | 'fulfilled' | 'shipped' | 'delivered' | 'cancelled' | 'refunded' | 'note' | 'return_requested' | 'return_approved' | 'return_received'

export interface OrderItem { id: string; sku: string; name: string; quantity: number; unitPrice: number; totalPrice: number; reason: OrderItemReason; variantLabel?: string }
export interface OrderTimelineEvent { id: string; kind: OrderTimelineKind; description: string; actor: string; occurredAt: string }
export interface OrderAddress { fullName: string; line1: string; line2?: string; city: string; postalCode: string; country: string; phone?: string }
export interface Order { id: string; orderNumber: string; customerEmail: string; customerName: string; status: OrderStatus; paymentStatus: OrderPaymentStatus; fulfillmentStatus: OrderFulfillmentStatus; currency: string; subtotal: number; shipping: number; tax: number; discount: number; total: number; items: OrderItem[]; timeline: OrderTimelineEvent[]; shippingAddress: OrderAddress; billingAddress: OrderAddress; notes?: string; tags: string[]; createdAt: string; updatedAt: string; confirmedAt?: string; shippedAt?: string; deliveredAt?: string; cancelledAt?: string; refundedAt?: string }
export interface OrderStore { orders: Map<string, Order>; sequence: number; auditLog: { id: string; type: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }[] }
