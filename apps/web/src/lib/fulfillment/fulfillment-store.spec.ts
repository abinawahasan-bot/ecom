import { describe, expect, it } from 'vitest'
import {
  createFulfillmentStore,
  getOrCreateTracking,
  nextInvoiceSequence,
  nextRefundSequence,
  nextRmaSequence,
} from './fulfillment-store'
import { generateRmaNumber, generateRefundNumber, generateInvoiceNumber, generateTrackingNumber, generateId } from './fulfillment-helpers'

describe('fulfillment-store', () => {
  describe('createFulfillmentStore', () => {
    it('returns fresh store with empty collections', () => {
      const store = createFulfillmentStore()
      expect(store.tracking.size).toBe(0)
      expect(store.shipments.size).toBe(0)
      expect(store.returns.size).toBe(0)
      expect(store.refunds.size).toBe(0)
      expect(store.invoices.size).toBe(0)
      expect(store.rmaSequence).toBe(0)
      expect(store.refundSequence).toBe(0)
      expect(store.invoiceSequence).toBe(0)
    })
  })

  describe('getOrCreateTracking', () => {
    it('creates a new tracking record on first call', () => {
      const store = createFulfillmentStore()
      const t = getOrCreateTracking(store, 'ord_1', 'ORD-001')
      expect(t.orderId).toBe('ord_1')
      expect(t.orderNumber).toBe('ORD-001')
      expect(t.status).toBe('pending')
      expect(t.events).toEqual([])
    })

    it('returns same instance on subsequent calls', () => {
      const store = createFulfillmentStore()
      const a = getOrCreateTracking(store, 'ord_1', 'ORD-001')
      const b = getOrCreateTracking(store, 'ord_1', 'ORD-001')
      expect(a).toBe(b)
    })
  })

  describe('sequence helpers', () => {
    it('nextRmaSequence increments', () => {
      const store = createFulfillmentStore()
      expect(nextRmaSequence(store)).toBe(1)
      expect(nextRmaSequence(store)).toBe(2)
    })

    it('nextRefundSequence increments', () => {
      const store = createFulfillmentStore()
      expect(nextRefundSequence(store)).toBe(1)
      expect(nextRefundSequence(store)).toBe(2)
    })

    it('nextInvoiceSequence increments', () => {
      const store = createFulfillmentStore()
      expect(nextInvoiceSequence(store)).toBe(1)
      expect(nextInvoiceSequence(store)).toBe(2)
    })
  })

  describe('number generators', () => {
    it('generateId produces prefixed id', () => {
      const id = generateId('abc')
      expect(id.startsWith('abc_')).toBe(true)
    })

    it('generateTrackingNumber uses carrier prefix', () => {
      const ups = generateTrackingNumber('ups')
      expect(ups.startsWith('UPS')).toBe(true)
      const dhl = generateTrackingNumber('dhl')
      expect(dhl.startsWith('DHL')).toBe(true)
    })

    it('generateRmaNumber includes year and sequence', () => {
      const rma = generateRmaNumber(42)
      expect(rma).toMatch(/^RMA-\d{4}-000042$/)
    })

    it('generateRefundNumber includes year and sequence', () => {
      const r = generateRefundNumber(7)
      expect(r).toMatch(/^REF-\d{4}-000007$/)
    })

    it('generateInvoiceNumber supports custom prefix', () => {
      const inv = generateInvoiceNumber(99, 'BL')
      expect(inv).toMatch(/^BL-\d{4}-000099$/)
    })
  })
})
