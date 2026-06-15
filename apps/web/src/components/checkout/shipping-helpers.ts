import type {
  Address,
  OrderItem,
  ShippingMethod,
  ShippingQuote,
} from './checkout-types'

export interface ShippingCalculationInput {
  items: OrderItem[]
  address?: Address
  methods?: ShippingMethod[]
  freeShippingCouponActive?: boolean
}

export function calculateShipping(
  method: ShippingMethod,
  items: OrderItem[],
  options: { freeShippingCouponActive?: boolean; address?: Address } = {},
): ShippingQuote {
  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  const currency = method.currency
  let price = method.price
  let free = false
  let unavailable = false
  let unavailableReason: string | undefined

  if (method.countries && method.countries.length > 0 && options.address) {
    if (!method.countries.includes(options.address.countryCode)) {
      unavailable = true
      unavailableReason = `Not available in ${options.address.country}`
    }
  }
  if (method.regions && method.regions.length > 0 && options.address) {
    if (!method.regions.includes(options.address.region)) {
      unavailable = true
      unavailableReason = `Not available in ${options.address.region}`
    }
  }

  if (method.freeThreshold !== undefined && subtotal >= method.freeThreshold) {
    free = true
    price = 0
  }
  if (method.free) {
    free = true
    price = 0
  }
  if (options.freeShippingCouponActive && method.id === 'standard') {
    free = true
    price = 0
  }

  const now = new Date()
  const min = new Date(now.getTime() + method.estimatedDaysMin * 24 * 60 * 60 * 1000)
  const max = new Date(now.getTime() + method.estimatedDaysMax * 24 * 60 * 60 * 1000)
  const fmt = (d: Date): string => d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  const estimatedDelivery = min.getTime() === max.getTime() ? fmt(min) : `${fmt(min)} – ${fmt(max)}`

  return {
    method,
    price: roundCurrency(price),
    currency,
    estimatedDelivery,
    free,
    unavailable,
    ...(unavailableReason !== undefined ? { unavailableReason } : {}),
  }
}

export function getAvailableShippingMethods(
  items: OrderItem[],
  methods: ShippingMethod[],
  options: { address?: Address; freeShippingCouponActive?: boolean } = {},
): ShippingQuote[] {
  return methods.map(m => calculateShipping(m, items, options))
}

export function getCheapestShipping(items: OrderItem[], methods: ShippingMethod[]): ShippingQuote | undefined {
  const quotes = getAvailableShippingMethods(items, methods).filter(q => !q.unavailable)
  if (quotes.length === 0) return undefined
  return quotes.reduce((cheapest, q) => (q.price < cheapest.price ? q : cheapest))
}

export function getFastestShipping(items: OrderItem[], methods: ShippingMethod[]): ShippingQuote | undefined {
  const quotes = getAvailableShippingMethods(items, methods).filter(q => !q.unavailable)
  if (quotes.length === 0) return undefined
  return quotes.reduce((fastest, q) => (q.method.estimatedDaysMin < fastest.method.estimatedDaysMin ? q : fastest))
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}
