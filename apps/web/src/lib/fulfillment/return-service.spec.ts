import { describe, expect, it, beforeEach } from 'vitest'
import { createFulfillmentStore } from './fulfillment-store'
import { attachRefundToReturn, cancelReturn, canTransitionReturnStatus, createReturn, getReturn, isReturnWithinPolicy, listReturnEvents, updateReturn } from './return-service'
import { addTrackingEvent } from './tracking-service'

const SAMPLE_ITEMS = [
  {
    productId: 'prod_1',
    variantId: 'var_1',
    name: 'Widget',
    quantity: 1,
    unitPrice: 1000,
    totalPrice: 1000,
    reason: 'defective' as const,
    condition: 'new_unopened' as const,
  },
]

describe('return-service', () => {
  let store: ReturnType<typeof createFulfillmentStore>

  beforeEach(() => {
    store = createFulfillmentStore()
  })

  describe('canTransitionReturnStatus', () => {
    it('allows valid transitions', () => {
      expect(canTransitionReturnStatus('requested', 'awaiting_approval')).toBe(true)
      expect(canTransitionReturnStatus('approved', 'shipped')).toBe(true)
      expect(canTransitionReturnStatus('received', 'inspecting')).toBe(true)
    })

    it('rejects invalid transitions', () => {
      expect(canTransitionReturnStatus('requested', 'shipped')).toBe(false)
      expect(canTransitionReturnStatus('completed', 'cancelled')).toBe(false)
    })
  })

  describe('isReturnWithinPolicy', () => {
    it('returns true when within days', () => {
      expect(isReturnWithinPolicy('2025-06-15T00:00:00.000Z', '2025-06-01T00:00:00.000Z', 30)).toBe(true)
    })

    it('returns false when outside days', () => {
      expect(isReturnWithinPolicy('2025-08-15T00:00:00.000Z', '2025-06-01T00:00:00.000Z', 30)).toBe(false)
    })

    it('returns true when deliveredAt is undefined', () => {
      expect(isReturnWithinPolicy('2025-06-15T00:00:00.000Z', undefined, 30)).toBe(true)
    })
  })

  describe('createReturn', () => {
    it('creates a return with RMA number', () => {
      const r = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'cust_1',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.rmaNumber).toMatch(/^RMA-\d{4}-000001$/)
      expect(r.data?.status).toBe('requested')
      expect(r.data?.totalItemValue).toBe(1000)
      expect(r.data?.refundableAmount).toBe(1000)
    })

    it('rejects missing orderId', () => {
      const r = createReturn(store, {
        orderId: '',
        orderNumber: 'X',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'customer_ship',
      })
      expect(r.ok).toBe(false)
    })

    it('rejects invalid item quantity', () => {
      const r = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: [{ ...SAMPLE_ITEMS[0]!, quantity: 0 }],
        shippingMethod: 'customer_ship',
      })
      expect(r.ok).toBe(false)
    })

    it('marks withinPolicy false when outside return window', () => {
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_placed', status: 'pending', title: 'placed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'order_confirmed', status: 'confirmed', title: 'confirmed' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'preparing', status: 'processing', title: 'preparing' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'shipped', status: 'shipped', title: 'shipped' })
      addTrackingEvent(store, { orderId: 'ord_1', type: 'delivered', status: 'delivered', title: 'delivered', occurredAt: '2020-01-01T00:00:00.000Z' })
      const r = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'customer_ship',
        returnPolicyDays: 30,
      })
      expect(r.ok).toBe(true)
      expect(r.data?.withinPolicy).toBe(false)
    })
  })

  describe('updateReturn', () => {
    it('transitions status and records event', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      const r = updateReturn(store, c.data!.id, { status: 'approved' }, { id: 'admin_1', name: 'Admin' })
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('approved')
      const ret = getReturn(store, c.data!.id)
      const events = listReturnEvents(ret!)
      expect(events.some((e) => e.type === 'status_changed' && e.toStatus === 'approved')).toBe(true)
    })

    it('rejects invalid state transition', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      const r = updateReturn(store, c.data!.id, { status: 'completed' })
      expect(r.ok).toBe(false)
    })

    it('applies resolvedItems and recomputes refundable amount', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      const r = updateReturn(store, c.data!.id, {
        resolvedItems: [{ productId: 'prod_1', variantId: 'var_1', resolvedQuantity: 1, resolvedAmount: 500 }],
      })
      expect(r.ok).toBe(true)
      expect(r.data?.refundableAmount).toBe(500)
    })

    it('returns error for unknown return', () => {
      const r = updateReturn(store, 'ret_x', { status: 'approved' })
      expect(r.ok).toBe(false)
    })
  })

  describe('attachRefundToReturn', () => {
    it('links refund to return and adds event', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      const r = attachRefundToReturn(store, c.data!.id, 'ref_1')
      expect(r.ok).toBe(true)
      expect(r.data?.refundId).toBe('ref_1')
      const ret = getReturn(store, c.data!.id)!
      expect(ret.events.some((e) => e.type === 'refund_issued')).toBe(true)
    })

    it('returns error for unknown return', () => {
      expect(attachRefundToReturn(store, 'ret_x', 'ref_1').ok).toBe(false)
    })
  })

  describe('cancelReturn', () => {
    it('cancels a non-completed return', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'changed_mind',
        items: SAMPLE_ITEMS,
        shippingMethod: 'customer_ship',
      })
      const r = cancelReturn(store, c.data!.id, 'changed mind')
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('cancelled')
    })

    it('returns existing for already cancelled', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'changed_mind',
        items: SAMPLE_ITEMS,
        shippingMethod: 'customer_ship',
      })
      cancelReturn(store, c.data!.id)
      const r = cancelReturn(store, c.data!.id)
      expect(r.ok).toBe(true)
    })

    it('rejects cancelling completed', () => {
      const c = createReturn(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        primaryReason: 'defective',
        items: SAMPLE_ITEMS,
        shippingMethod: 'prepaid_label',
      })
      updateReturn(store, c.data!.id, { status: 'approved' })
      updateReturn(store, c.data!.id, { status: 'shipped' })
      updateReturn(store, c.data!.id, { status: 'received' })
      updateReturn(store, c.data!.id, { status: 'inspecting' })
      updateReturn(store, c.data!.id, { status: 'awaiting_refund' })
      updateReturn(store, c.data!.id, { status: 'completed' })
      const r = cancelReturn(store, c.data!.id)
      expect(r.ok).toBe(false)
    })
  })
})
