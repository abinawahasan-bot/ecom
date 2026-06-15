import type {
  Address,
  OrderItem,
  TaxBreakdown,
  TaxLine,
  TaxRate,
} from './checkout-types'

export interface TaxCalculationInput {
  items: OrderItem[]
  address: Address
  shipping: number
  shippingCurrency: string
  taxRates: TaxRate[]
  discount?: number
}

export function getTaxRate(
  address: Address,
  taxRates: TaxRate[],
): TaxRate {
  const exact = taxRates.find(
    r => r.country === address.countryCode && r.region === address.region,
  )
  if (exact) return exact
  const country = taxRates.find(
    r => r.country === address.countryCode && r.region === undefined,
  )
  if (country) return country
  return (
    taxRates.find(r => r.country === '*') ??
    { id: 'fallback', label: 'Tax', country: '*', rate: 0, inclusive: false, appliesToShipping: false }
  )
}

export function calculateTax(input: TaxCalculationInput): TaxBreakdown {
  const rate = getTaxRate(input.address, input.taxRates)
  if (rate.rate <= 0) {
    return { lines: [], total: 0, currency: input.shippingCurrency }
  }
  const subtotal = input.items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const taxableBase = Math.max(0, subtotal - (input.discount ?? 0))
  const taxableShipping = rate.appliesToShipping ? input.shipping : 0
  const totalTaxable = taxableBase + taxableShipping
  const amount = roundCurrency((totalTaxable * rate.rate) / 100)
  const line: TaxLine = {
    label: rate.label,
    rate: rate.rate,
    amount,
    currency: input.shippingCurrency,
    inclusive: rate.inclusive,
  }
  return { lines: [line], total: amount, currency: input.shippingCurrency }
}

export function formatTaxLabel(rate: number, label?: string): string {
  const pct = `${rate}%`
  if (!label) return pct
  return `${label} (${pct})`
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}
