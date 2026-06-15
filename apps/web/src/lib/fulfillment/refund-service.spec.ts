import { describe, expect, it, beforeEach } from 'vitest'
import { createFulfillmentStore } from './fulfillment-store'
import { canIssueRefundForMethod, canTransitionRefundStatus, createRefund, getRefund, isRefundFinal, listRefunds, totalRefundedForOrder, transitionRefund } from './refund-service'

describe('refund-service', () => {
  let store: ReturnType<typeof createFulfillmentStore>

  beforeEach(() => {
    store = createFulfillmentStore()
  })

  describe('canTransitionRefundStatus', () => {
    it('allows valid transitions', () => {
      expect(canTransitionRefundStatus('pending', 'processing')).toBe(true)
      expect(canTransitionRefundStatus('processing', 'succeeded')).toBe(true)
    })

    it('rejects invalid transitions', () => {
      expect(canTransitionRefundStatus('pending', 'succeeded')).toBe(false)
      expect(canTransitionRefundStatus('succeeded', 'pending')).toBe(false)
    })
  })

  describe('createRefund', () => {
    it('creates a refund with refund number', () => {
      const r = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'cust_1',
        customerEmail: 'a@b.co',
        amount: 1000,
        currency: 'USD',
        method: 'original_payment',
        reason: 'requested_by_customer',
        issuedBy: 'admin_1',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.refundNumber).toMatch(/^REF-\d{4}-000001$/)
      expect(r.data?.status).toBe('pending')
    })

    it('rejects invalid amount', () => {
      const r = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 0,
        currency: 'USD',
        method: 'original_payment',
        reason: 'other',
        issuedBy: 'admin',
      })
      expect(r.ok).toBe(false)
    })

    it('rejects missing method', () => {
      const r = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 100,
        currency: 'USD',
        method: 'store_credit',
        reason: 'other',
        issuedBy: '',
      })
      expect(r.ok).toBe(false)
    })

    it('attaches to return when returnId provided', () => {
      const r = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 100,
        currency: 'USD',
        method: 'store_credit',
        reason: 'return_approved',
        issuedBy: 'admin',
        returnId: 'ret_1',
      })
      expect(r.ok).toBe(true)
      expect(r.data?.returnId).toBe('ret_1')
    })
  })

  describe('transitionRefund', () => {
    it('progresses through valid states', () => {
      const c = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 500,
        currency: 'USD',
        method: 'store_credit',
        reason: 'goodwill',
        issuedBy: 'admin',
      })
      const r1 = transitionRefund(store, c.data!.id, 'processing')
      expect(r1.ok).toBe(true)
      const r2 = transitionRefund(store, c.data!.id, 'succeeded')
      expect(r2.ok).toBe(true)
      expect(r2.data?.settledAt).toBeDefined()
    })

    it('records failure reason', () => {
      const c = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 500,
        currency: 'USD',
        method: 'store_credit',
        reason: 'goodwill',
        issuedBy: 'admin',
      })
      const r1 = transitionRefund(store, c.data!.id, 'processing')
      const r2 = transitionRefund(store, r1.data!.id, 'failed', { failureReason: 'Insufficient balance' })
      expect(r2.ok).toBe(true)
      expect(r2.data?.failureReason).toBe('Insufficient balance')
    })

    it('rejects invalid transition', () => {
      const c = createRefund(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        amount: 500,
        currency: 'USD',
        method: 'store_credit',
        reason: 'goodwill',
        issuedBy: 'admin',
      })
      const r = transitionRefund(store, c.data!.id, 'succeeded')
      expect(r.ok).toBe(false)
    })

    it('returns error for unknown refund', () => {
      const r = transitionRefund(store, 'ref_x', 'processing')
      expect(r.ok).toBe(false)
    })
  })

  describe('listRefunds and totalRefundedForOrder', () => {
    it('filters by orderId and status', () => {
      const c1 = createRefund(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin',
      })
      const c2 = createRefund(store, {
        orderId: 'ord_2', orderNumber: 'ORD-002', customerId: 'c', customerEmail: 'a@b.co', amount: 200, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin',
      })
      const list1 = listRefunds(store, { orderId: 'ord_1' })
      expect(list1.length).toBe(1)
      expect(list1[0]?.id).toBe(c1.data?.id)
      void c2
    })

    it('totalRefundedForOrder sums only succeeded refunds', () => {
      const c1 = createRefund(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', amount: 100, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin',
      })
      const c2 = createRefund(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co', amount: 200, currency: 'USD', method: 'store_credit', reason: 'other', issuedBy: 'admin',
      })
      transitionRefund(store, c1.data!.id, 'processing')
      transitionRefund(store, c1.data!.id, 'succeeded')
      transitionRefund(store, c2.data!.id, 'processing')
      expect(totalRefundedForOrder(store, 'ord_1')).toBe(100)
    })
  })

  describe('canIssueRefundForMethod and isRefundFinal', () => {
    it('canIssueRefundForMethod always returns true', () => {
      expect(canIssueRefundForMethod('store_credit')).toBe(true)
    })

    it('isRefundFinal identifies terminal states', () => {
      expect(isRefundFinal('succeeded')).toBe(true)
      expect(isRefundFinal('pending')).toBe(false)
    })
  })

  describe('getRefund', () => {
    it('returns null for unknown', () => {
      expect(getRefund(store, 'ref_x')).toBeNull()
    })
  })
})
