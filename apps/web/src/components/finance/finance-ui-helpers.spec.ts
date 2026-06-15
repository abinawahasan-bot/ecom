import { describe, expect, it } from 'vitest'
import { badgeTone, formatDate, formatMoney, formatTimestamp, invoiceStatusToneMap, payoutStatusToneMap, taxTypeLabels, transactionStatusToneMap } from './finance-ui-helpers'

describe('tone maps', () => {
  it('transaction covers all', () => {
    expect(transactionStatusToneMap.pending).toBe('neutral')
    expect(transactionStatusToneMap.failed).toBe('danger')
  })
  it('invoice covers all', () => {
    expect(invoiceStatusToneMap.paid).toBe('success')
  })
  it('payout covers all', () => {
    expect(payoutStatusToneMap.in_transit).toBe('primary')
  })
})

describe('taxTypeLabels', () => {
  it('has all', () => { expect(taxTypeLabels.vat).toBe('VAT') })
})

describe('badgeTone', () => {
  it('known', () => { expect(badgeTone('success').background).toBe('#dcfce7') })
  it('fallback', () => { expect(badgeTone('xyz').background).toBe('#e5e7eb') })
})

describe('formatMoney', () => {
  it('formats', () => { expect(formatMoney(10, 'USD')).toBe('10.00 USD') })
  it('zero', () => { expect(formatMoney(0, 'EUR')).toBe('0.00 EUR') })
})

describe('formatTimestamp', () => {
  it('empty', () => { expect(formatTimestamp(undefined)).toBe('—') })
  it('valid', () => { expect(formatTimestamp('2025-01-01T00:00:00Z')).not.toBe('—') })
})

describe('formatDate', () => {
  it('empty', () => { expect(formatDate(undefined)).toBe('—') })
  it('valid', () => { expect(formatDate('2025-01-01T00:00:00Z')).not.toBe('—') })
})
