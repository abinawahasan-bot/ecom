import { describe, expect, it } from 'vitest'
import { FINANCE_CONFIG } from './finance-config'

describe('FINANCE_CONFIG', () => {
  it('has currencies', () => { expect(FINANCE_CONFIG.currencies.length).toBeGreaterThan(5) })
  it('has transaction statuses', () => { expect(FINANCE_CONFIG.transactionStatuses.length).toBeGreaterThan(5) })
  it('has transaction types', () => { expect(FINANCE_CONFIG.transactionTypes.length).toBeGreaterThan(5) })
  it('has card brands', () => { expect(FINANCE_CONFIG.cardBrands.length).toBeGreaterThan(3) })
  it('has invoice statuses', () => { expect(FINANCE_CONFIG.invoiceStatuses.length).toBeGreaterThan(3) })
  it('has payout statuses', () => { expect(FINANCE_CONFIG.payoutStatuses.length).toBeGreaterThan(3) })
  it('has tax types', () => { expect(FINANCE_CONFIG.taxTypes.length).toBeGreaterThan(5) })
  it('has base currency', () => { expect(FINANCE_CONFIG.baseCurrency).toBeTruthy() })
  it('has risk score bounds', () => {
    expect(FINANCE_CONFIG.maxRiskScore).toBe(100)
    expect(FINANCE_CONFIG.minRiskScore).toBe(0)
  })
})
