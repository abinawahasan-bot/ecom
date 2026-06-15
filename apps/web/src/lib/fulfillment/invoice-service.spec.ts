import { describe, expect, it, beforeEach } from 'vitest'
import { createFulfillmentStore } from './fulfillment-store'
import { canTransitionInvoiceStatus, checkOverdueInvoices, computeInvoiceTotals, createInvoice, getInvoice, listInvoices, markInvoiceAsViewed, recordInvoicePayment, recordInvoiceRefund, updateInvoiceStatus } from './invoice-service'

const SAMPLE_ADDRESS = {
  name: 'Acme Inc',
  street1: '100 Industrial Way',
  city: 'Springfield',
  region: 'IL',
  postalCode: '62701',
  countryCode: 'US',
}

const SAMPLE_ITEMS = [
  { name: 'Widget', quantity: 2, unitPrice: 1000, totalPrice: 2000 },
  { name: 'Gadget', quantity: 1, unitPrice: 500, totalPrice: 500 },
]

describe('invoice-service', () => {
  let store: ReturnType<typeof createFulfillmentStore>

  beforeEach(() => {
    store = createFulfillmentStore()
  })

  describe('canTransitionInvoiceStatus', () => {
    it('allows valid transitions', () => {
      expect(canTransitionInvoiceStatus('draft', 'issued')).toBe(true)
      expect(canTransitionInvoiceStatus('issued', 'paid')).toBe(true)
    })

    it('rejects invalid transitions', () => {
      expect(canTransitionInvoiceStatus('paid', 'draft')).toBe(false)
      expect(canTransitionInvoiceStatus('void', 'paid')).toBe(false)
    })
  })

  describe('computeInvoiceTotals', () => {
    it('computes subtotal from items', () => {
      const t = computeInvoiceTotals({ items: SAMPLE_ITEMS, shippingTotal: 0, discountTotal: 0, tipTotal: 0, taxes: [] })
      expect(t.subtotal).toBe(2500)
      expect(t.grandTotal).toBe(2500)
    })

    it('adds taxes and shipping, subtracts discount', () => {
      const t = computeInvoiceTotals({
        items: SAMPLE_ITEMS,
        shippingTotal: 500,
        discountTotal: 200,
        tipTotal: 100,
        taxes: [{ label: 'VAT', rate: 0.1, amount: 250 }],
      })
      expect(t.subtotal).toBe(2500)
      expect(t.taxTotal).toBe(250)
      expect(t.grandTotal).toBe(2500 - 200 + 250 + 500 + 100)
    })

    it('clamps grandTotal to 0 minimum', () => {
      const t = computeInvoiceTotals({
        items: [{ name: 'X', quantity: 1, unitPrice: 100, totalPrice: 100 }],
        shippingTotal: 0,
        discountTotal: 1000,
        tipTotal: 0,
        taxes: [],
      })
      expect(t.grandTotal).toBe(0)
    })
  })

  describe('createInvoice', () => {
    it('creates invoice with computed totals and number', () => {
      const r = createInvoice(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'cust_1',
        customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS,
        currency: 'USD',
        billingAddress: SAMPLE_ADDRESS,
        shippingTotal: 500,
        taxes: [{ label: 'VAT', rate: 0.1, amount: 250 }],
      })
      expect(r.ok).toBe(true)
      expect(r.data?.invoiceNumber).toMatch(/^INV-\d{4}-000001$/)
      expect(r.data?.subtotal).toBe(2500)
      expect(r.data?.grandTotal).toBe(2500 + 500 + 250)
      expect(r.data?.amountDue).toBe(2500 + 500 + 250)
      expect(r.data?.paymentTerms).toBe('Net 30')
      expect(r.data?.dueAt).toBeDefined()
    })

    it('rejects empty items', () => {
      const r = createInvoice(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        items: [],
        currency: 'USD',
        billingAddress: SAMPLE_ADDRESS,
      })
      expect(r.ok).toBe(false)
    })

    it('rejects negative unit price', () => {
      const r = createInvoice(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        items: [{ name: 'X', quantity: 1, unitPrice: -10, totalPrice: 0 }],
        currency: 'USD',
        billingAddress: SAMPLE_ADDRESS,
      })
      expect(r.ok).toBe(false)
    })

    it('respects custom numberPrefix', () => {
      const r = createInvoice(store, {
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        customerId: 'c',
        customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS,
        currency: 'USD',
        billingAddress: SAMPLE_ADDRESS,
      }, { numberPrefix: 'BL' })
      expect(r.ok).toBe(true)
      expect(r.data?.invoiceNumber.startsWith('BL-')).toBe(true)
    })
  })

  describe('updateInvoiceStatus', () => {
    it('transitions draft to issued', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS,
      })
      const r = updateInvoiceStatus(store, c.data!.id, 'issued')
      expect(r.ok).toBe(true)
      expect(r.data?.issuedAt).toBeDefined()
    })

    it('rejects invalid transition', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS,
      })
      const r = updateInvoiceStatus(store, c.data!.id, 'paid')
      expect(r.ok).toBe(false)
    })

    it('returns error for unknown invoice', () => {
      expect(updateInvoiceStatus(store, 'inv_x', 'issued').ok).toBe(false)
    })
  })

  describe('recordInvoicePayment', () => {
    it('records partial payment and transitions to partially_paid', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'issued',
      })
      const r = recordInvoicePayment(store, c.data!.id, 1000)
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('partially_paid')
      expect(r.data?.amountPaid).toBe(1000)
      expect(r.data?.amountDue).toBe(1500)
    })

    it('records full payment and transitions to paid', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'issued',
      })
      const r = recordInvoicePayment(store, c.data!.id, 2500)
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('paid')
      expect(r.data?.amountDue).toBe(0)
      expect(r.data?.paidAt).toBeDefined()
    })

    it('rejects amount exceeding due', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'issued',
      })
      const r = recordInvoicePayment(store, c.data!.id, 5000)
      expect(r.ok).toBe(false)
    })
  })

  describe('recordInvoiceRefund', () => {
    it('records full refund and sets status refunded', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'issued',
      })
      recordInvoicePayment(store, c.data!.id, 2500)
      const r = recordInvoiceRefund(store, c.data!.id, 2500)
      expect(r.ok).toBe(true)
      expect(r.data?.status).toBe('refunded')
    })
  })

  describe('markInvoiceAsViewed', () => {
    it('sets viewedAt on first call', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'sent',
      })
      const r = markInvoiceAsViewed(store, c.data!.id)
      expect(r.ok).toBe(true)
      expect(r.data?.viewedAt).toBeDefined()
    })

    it('is idempotent', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'sent',
      })
      const r1 = markInvoiceAsViewed(store, c.data!.id)
      const r2 = markInvoiceAsViewed(store, c.data!.id)
      expect(r1.data?.viewedAt).toBe(r2.data?.viewedAt)
    })
  })

  describe('listInvoices and getInvoice', () => {
    it('filters by status and orderId', () => {
      const c1 = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS,
      })
      const c2 = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS,
      })
      updateInvoiceStatus(store, c2.data!.id, 'issued')
      const list = listInvoices(store, { orderId: 'ord_1', status: 'draft' })
      expect(list.length).toBe(1)
      expect(list[0]?.id).toBe(c1.data?.id)
    })

    it('getInvoice returns null for unknown', () => {
      expect(getInvoice(store, 'inv_x')).toBeNull()
    })
  })

  describe('checkOverdueInvoices', () => {
    it('returns invoices with dueAt in the past', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'sent', dueAt: '2020-01-01T00:00:00.000Z',
      })
      const overdue = checkOverdueInvoices(store, '2025-01-01T00:00:00.000Z')
      expect(overdue.some((i) => i.id === c.data?.id)).toBe(true)
    })

    it('returns empty when no invoices are overdue', () => {
      const c = createInvoice(store, {
        orderId: 'ord_1', orderNumber: 'ORD-001', customerId: 'c', customerEmail: 'a@b.co',
        items: SAMPLE_ITEMS, currency: 'USD', billingAddress: SAMPLE_ADDRESS, status: 'sent', dueAt: '2030-01-01T00:00:00.000Z',
      })
      const overdue = checkOverdueInvoices(store, '2025-01-01T00:00:00.000Z')
      expect(overdue.some((i) => i.id === c.data?.id)).toBe(false)
    })
  })
})
