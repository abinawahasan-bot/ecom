import { describe, expect, it } from 'vitest'
import {
  addDays,
  daysBetween,
  formatAddress,
  formatCurrencyAmount,
  formatDate,
  formatInvoiceStatus,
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
  isInvoiceTerminal,
  isRefundTerminal,
  isReturnTerminal,
  isShipmentTerminal,
  isValidCountryCode,
  isValidCurrency,
  isValidEmail,
  isValidPostalCode,
} from './fulfillment-helpers'

describe('fulfillment-helpers', () => {
  describe('date utilities', () => {
    it('addDays returns ISO string offset by N days', () => {
      const base = '2025-06-15T12:00:00.000Z'
      expect(addDays(base, 7)).toBe('2025-06-22T12:00:00.000Z')
    })

    it('addDays works with zero days', () => {
      const base = '2025-06-15T12:00:00.000Z'
      expect(addDays(base, 0)).toBe(base)
    })

    it('daysBetween returns whole day difference', () => {
      expect(daysBetween('2025-01-01T00:00:00.000Z', '2025-01-04T00:00:00.000Z')).toBe(3)
    })

    it('daysBetween returns negative when reversed', () => {
      expect(daysBetween('2025-01-04T00:00:00.000Z', '2025-01-01T00:00:00.000Z')).toBe(-3)
    })
  })

  describe('validators', () => {
    it('isValidCurrency accepts 3-letter uppercase', () => {
      expect(isValidCurrency('USD')).toBe(true)
      expect(isValidCurrency('IDR')).toBe(true)
      expect(isValidCurrency('usd')).toBe(false)
      expect(isValidCurrency('US')).toBe(false)
      expect(isValidCurrency(null)).toBe(false)
    })

    it('isValidEmail checks basic email format', () => {
      expect(isValidEmail('a@b.co')).toBe(true)
      expect(isValidEmail('not-an-email')).toBe(false)
      expect(isValidEmail(123)).toBe(false)
    })

    it('isValidCountryCode requires 2-letter uppercase', () => {
      expect(isValidCountryCode('US')).toBe(true)
      expect(isValidCountryCode('us')).toBe(false)
      expect(isValidCountryCode('USA')).toBe(false)
    })

    it('isValidPostalCode requires 2-12 chars', () => {
      expect(isValidPostalCode('12345')).toBe(true)
      expect(isValidPostalCode('a')).toBe(false)
      expect(isValidPostalCode('1234567890123')).toBe(false)
    })
  })

  describe('formatCurrencyAmount', () => {
    it('formats USD with 2 decimals', () => {
      expect(formatCurrencyAmount(123456, 'USD')).toBe('$1,234.56')
    })

    it('formats JPY without decimals', () => {
      expect(formatCurrencyAmount(5000, 'JPY')).toBe('¥5,000')
    })

    it('formats IDR without decimals', () => {
      expect(formatCurrencyAmount(150000, 'IDR')).toMatch(/IDR.*150,000|Rp.*150,000/)
    })
  })

  describe('formatDate', () => {
    it('returns em-dash for undefined', () => {
      expect(formatDate(undefined)).toBe('—')
    })

    it('formats valid ISO string', () => {
      const result = formatDate('2025-06-15T12:00:00.000Z')
      expect(typeof result).toBe('string')
      expect(result.length).toBeGreaterThan(5)
    })
  })

  describe('formatAddress', () => {
    it('concatenates address fields with separators', () => {
      const result = formatAddress({
        name: 'Jane Doe',
        street1: '123 Main St',
        city: 'Springfield',
        region: 'IL',
        postalCode: '62701',
        countryCode: 'US',
      })
      expect(result).toContain('Jane Doe')
      expect(result).toContain('123 Main St')
      expect(result).toContain('Springfield')
    })

    it('includes street2 when present', () => {
      const result = formatAddress({
        name: 'A',
        street1: '1 First',
        street2: 'Apt 5',
        city: 'City',
        region: 'ST',
        postalCode: '00000',
        countryCode: 'US',
      })
      expect(result).toContain('Apt 5')
    })
  })

  describe('status labels and tones', () => {
    it('formatTrackingStatus returns labels for known statuses', () => {
      expect(formatTrackingStatus('delivered')).toBe('Delivered')
      expect(formatTrackingStatus('partially_shipped')).toBe('Partially Shipped')
    })

    it('getTrackingStatusTone maps statuses to tones', () => {
      expect(getTrackingStatusTone('delivered')).toBe('success')
      expect(getTrackingStatusTone('on_hold')).toBe('warning')
      expect(getTrackingStatusTone('refunded')).toBe('danger')
    })

    it('formatShipmentStatus returns labels', () => {
      expect(formatShipmentStatus('in_transit')).toBe('In Transit')
      expect(formatShipmentStatus('returned_to_sender')).toBe('Returned to Sender')
    })

    it('getShipmentStatusTone maps statuses to tones', () => {
      expect(getShipmentStatusTone('delivered')).toBe('success')
      expect(getShipmentStatusTone('delivery_exception')).toBe('warning')
      expect(getShipmentStatusTone('lost')).toBe('danger')
    })

    it('formatReturnStatus returns labels', () => {
      expect(formatReturnStatus('awaiting_approval')).toBe('Awaiting Approval')
      expect(formatReturnStatus('completed')).toBe('Completed')
    })

    it('getReturnStatusTone maps statuses to tones', () => {
      expect(getReturnStatusTone('rejected')).toBe('danger')
      expect(getReturnStatusTone('approved')).toBe('info')
      expect(getReturnStatusTone('completed')).toBe('success')
    })

    it('formatRefundStatus returns labels', () => {
      expect(formatRefundStatus('requires_action')).toBe('Requires Action')
    })

    it('getRefundStatusTone maps statuses to tones', () => {
      expect(getRefundStatusTone('failed')).toBe('danger')
      expect(getRefundStatusTone('succeeded')).toBe('success')
    })

    it('formatInvoiceStatus returns labels', () => {
      expect(formatInvoiceStatus('partially_paid')).toBe('Partially Paid')
    })

    it('getInvoiceStatusTone maps statuses to tones', () => {
      expect(getInvoiceStatusTone('paid')).toBe('success')
      expect(getInvoiceStatusTone('overdue')).toBe('danger')
    })

    it('formatReturnReason returns labels', () => {
      expect(formatReturnReason('damaged_in_transit')).toBe('Damaged in transit')
    })

    it('formatRefundReason returns labels', () => {
      expect(formatRefundReason('requested_by_customer')).toBe('Requested by customer')
    })
  })

  describe('terminal status checks', () => {
    it('isShipmentTerminal identifies terminal states', () => {
      expect(isShipmentTerminal('delivered')).toBe(true)
      expect(isShipmentTerminal('lost')).toBe(true)
      expect(isShipmentTerminal('in_transit')).toBe(false)
    })

    it('isReturnTerminal identifies terminal states', () => {
      expect(isReturnTerminal('completed')).toBe(true)
      expect(isReturnTerminal('cancelled')).toBe(true)
      expect(isReturnTerminal('approved')).toBe(false)
    })

    it('isRefundTerminal identifies terminal states', () => {
      expect(isRefundTerminal('succeeded')).toBe(true)
      expect(isRefundTerminal('failed')).toBe(true)
      expect(isRefundTerminal('pending')).toBe(false)
    })

    it('isInvoiceTerminal identifies terminal states', () => {
      expect(isInvoiceTerminal('paid')).toBe(true)
      expect(isInvoiceTerminal('void')).toBe(true)
      expect(isInvoiceTerminal('issued')).toBe(false)
    })
  })
})
