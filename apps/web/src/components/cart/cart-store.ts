'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type {
  CartItem,
  CartItemInput,
  CartItemPrice,
  CartLine,
  CartShippingPolicy,
  CartSummary,
  CartTaxPolicy,
  CartDiscount,
} from './cart-types'

export interface CartState {
  items: CartItem[]
  hydrated: boolean
  add: (input: CartItemInput) => 'added' | 'merged'
  remove: (lineId: string) => boolean
  removeMany: (lineIds: string[]) => number
  removeByProduct: (productId: string) => number
  updateQuantity: (lineId: string, quantity: number) => 'updated' | 'removed' | 'invalid'
  updateVariant: (lineId: string, variantId: string, variant: CartItem['variant']) => 'updated' | 'merged' | 'invalid'
  updateNote: (lineId: string, note: string) => void
  clear: () => void
  has: (lineId: string) => boolean
  hasProduct: (productId: string) => boolean
  applyDiscount: (discount: CartDiscount) => void
  clearDiscount: () => void
  setHydrated: (hydrated: boolean) => void
}

const STORAGE_KEY = 'meridian.cart.v1'

function buildLineId(input: CartItemInput): string {
  return `cart-${input.productId}-${input.variantId}`
}

function buildCartItem(input: CartItemInput, addedAt?: string): CartItem {
  return {
    id: buildLineId(input),
    productId: input.productId,
    variantId: input.variantId,
    slug: input.slug,
    href: input.href,
    name: input.name,
    brand: input.brand,
    image: input.image,
    price: input.price,
    ...(input.compareAtPrice ? { compareAtPrice: input.compareAtPrice } : {}),
    quantity: Math.max(1, input.quantity ?? 1),
    variant: input.variant,
    additionalVariants: input.additionalVariants ?? [],
    addedAt: addedAt ?? new Date().toISOString(),
    ...(input.note ? { note: input.note } : {}),
    inStock: input.inStock ?? true,
    ...(input.lowStock ? { lowStock: input.lowStock } : {}),
    ...(input.availableCount !== undefined ? { availableCount: input.availableCount } : {}),
    ...(input.maxQuantityPerOrder !== undefined ? { maxQuantityPerOrder: input.maxQuantityPerOrder } : {}),
    ...(input.vendor ? { vendor: input.vendor } : {}),
  }
}

function clampQuantity(q: number, max?: number): number {
  const upper = max !== undefined ? max : 99
  return Math.max(1, Math.min(upper, q))
}

export const useCartStore = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,
      add: input => {
        const lineId = buildLineId(input)
        const existing = get().items.find(i => i.id === lineId)
        if (existing) {
          const max = existing.maxQuantityPerOrder
          const next = clampQuantity(existing.quantity + (input.quantity ?? 1), max)
          set({
            items: get().items.map(i =>
              i.id === lineId ? { ...i, quantity: next } : i,
            ),
          })
          return 'merged'
        }
        const item = buildCartItem(input)
        set({ items: [item, ...get().items] })
        return 'added'
      },
      remove: lineId => {
        const before = get().items.length
        set({ items: get().items.filter(i => i.id !== lineId) })
        return get().items.length < before
      },
      removeMany: lineIds => {
        const set_ = new Set(lineIds)
        const before = get().items.length
        set({ items: get().items.filter(i => !set_.has(i.id)) })
        return before - get().items.length
      },
      removeByProduct: productId => {
        const before = get().items.length
        set({ items: get().items.filter(i => i.productId !== productId) })
        return before - get().items.length
      },
      updateQuantity: (lineId, quantity) => {
        const target = get().items.find(i => i.id === lineId)
        if (!target) return 'invalid'
        if (quantity <= 0) {
          set({ items: get().items.filter(i => i.id !== lineId) })
          return 'removed'
        }
        const next = clampQuantity(quantity, target.maxQuantityPerOrder)
        set({
          items: get().items.map(i => (i.id === lineId ? { ...i, quantity: next } : i)),
        })
        return 'updated'
      },
      updateVariant: (lineId, _variantId, variant) => {
        const target = get().items.find(i => i.id === lineId)
        if (!target) return 'invalid'
        const newLineId = `cart-${target.productId}-${_variantId}`
        if (newLineId !== lineId) {
          const conflict = get().items.find(i => i.id === newLineId)
          if (conflict) {
            set({
              items: get().items
                .filter(i => i.id !== lineId)
                .map(i =>
                  i.id === newLineId
                    ? { ...i, quantity: clampQuantity(i.quantity + target.quantity, i.maxQuantityPerOrder) }
                    : i,
                ),
            })
            return 'merged'
          }
        }
        set({
          items: get().items.map(i =>
            i.id === lineId ? { ...i, variantId: _variantId, variant, id: newLineId } : i,
          ),
        })
        return 'updated'
      },
      updateNote: (lineId, note) => {
        set({
          items: get().items.map(i => (i.id === lineId ? { ...i, note } : i)),
        })
      },
      clear: () => set({ items: [] }),
      has: lineId => get().items.some(i => i.id === lineId),
      hasProduct: productId => get().items.some(i => i.productId === productId),
      applyDiscount: () => {},
      clearDiscount: () => {},
      setHydrated: hydrated => set({ hydrated }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ items: state.items }),
      onRehydrateStorage: () => state => {
        state?.setHydrated(true)
      },
      version: 1,
    },
  ),
)

export function getCartCount(state: CartState): number {
  return state.items.length
}

export function getCartItemCount(state: CartState): number {
  return state.items.reduce((sum, i) => sum + i.quantity, 0)
}

export function isInCart(state: CartState, lineId: string): boolean {
  return state.items.some(i => i.id === lineId)
}

export function isProductInCart(state: CartState, productId: string): boolean {
  return state.items.some(i => i.productId === productId)
}

export function getCartItem(state: CartState, lineId: string): CartItem | undefined {
  return state.items.find(i => i.id === lineId)
}

export function getCartItemByProductVariant(
  state: CartState,
  productId: string,
  variantId: string,
): CartItem | undefined {
  return state.items.find(i => i.productId === productId && i.variantId === variantId)
}

export function buildLine(item: CartItem): CartLine {
  const lineTotalAmount = roundCurrency(item.price.amount * item.quantity)
  const originalLineTotalAmount = roundCurrency(
    (item.compareAtPrice?.amount ?? item.price.amount) * item.quantity,
  )
  return {
    lineId: item.id,
    productId: item.productId,
    variantId: item.variantId,
    name: item.name,
    brand: item.brand,
    image: item.image,
    price: item.price,
    ...(item.compareAtPrice ? { compareAtPrice: item.compareAtPrice } : {}),
    quantity: item.quantity,
    variant: item.variant,
    lineTotal: { amount: lineTotalAmount, currency: item.price.currency },
    originalLineTotal: { amount: originalLineTotalAmount, currency: item.price.currency },
    inStock: item.inStock,
    ...(item.availableCount !== undefined ? { availableCount: item.availableCount } : {}),
    href: item.href,
  }
}

export function buildLines(items: CartItem[]): CartLine[] {
  return items.map(buildLine)
}

function roundCurrency(value: number): number {
  return Math.round(value * 100) / 100
}

function makePrice(amount: number, currency: string): CartItemPrice {
  return { amount: roundCurrency(amount), currency }
}

export interface BuildSummaryOptions {
  shippingPolicy?: CartShippingPolicy
  taxPolicy?: CartTaxPolicy
  discount?: CartDiscount
  freeShippingThreshold?: number
  shippingLabel?: string
  taxLabel?: string
  currency?: string
}

export function buildSummary(items: CartItem[], options: BuildSummaryOptions = {}): CartSummary {
  const currency = options.currency ?? items[0]?.price.currency ?? 'USD'
  const itemCount = items.reduce((sum, i) => sum + i.quantity, 0)
  const uniqueItemCount = items.length
  const subtotalAmount = roundCurrency(
    items.reduce((sum, i) => sum + i.price.amount * i.quantity, 0),
  )
  const compareAtSubtotalAmount = roundCurrency(
    items.reduce(
      (sum, i) => sum + (i.compareAtPrice?.amount ?? i.price.amount) * i.quantity,
      0,
    ),
  )
  const savingsAmount = roundCurrency(compareAtSubtotalAmount - subtotalAmount)

  const result: CartSummary = {
    itemCount,
    uniqueItemCount,
    subtotal: makePrice(subtotalAmount, currency),
    compareAtSubtotal: makePrice(compareAtSubtotalAmount, currency),
    savings: makePrice(savingsAmount, currency),
    estimatedTotal: makePrice(subtotalAmount, currency),
    currency,
  }

  if (options.discount) {
    const discount = options.discount
    const discountAmount =
      discount.type === 'percentage'
        ? roundCurrency((subtotalAmount * discount.value) / 100)
        : roundCurrency(discount.value)
    result.discount = discount
    result.discountTotal = makePrice(discountAmount, currency)
    result.estimatedTotal = makePrice(subtotalAmount - discountAmount, currency)
  }

  const freeShippingThreshold = options.shippingPolicy?.threshold ?? options.freeShippingThreshold
  if (freeShippingThreshold !== undefined) {
    result.freeShippingThreshold = makePrice(freeShippingThreshold, currency)
    if (subtotalAmount < freeShippingThreshold) {
      result.amountToFreeShipping = makePrice(
        roundCurrency(freeShippingThreshold - subtotalAmount),
        currency,
      )
    }
  }

  if (options.shippingPolicy) {
    const isFree =
      options.shippingPolicy.free ||
      (freeShippingThreshold !== undefined && subtotalAmount >= freeShippingThreshold)
    result.shippingFree = isFree
    if (!isFree) {
      result.shipping = makePrice(options.shippingPolicy.amount, currency)
      result.estimatedTotal = {
        amount: roundCurrency(result.estimatedTotal.amount + options.shippingPolicy.amount),
        currency,
      }
    }
    if (options.shippingPolicy.label) {
      result.shippingLabel = options.shippingPolicy.label
    } else if (isFree) {
      result.shippingLabel = 'Free'
    }
  }

  if (options.taxPolicy) {
    const taxableBase =
      (result.estimatedTotal.amount ?? subtotalAmount) -
      (result.shipping ? result.shipping.amount : 0)
    const taxAmount = roundCurrency((taxableBase * options.taxPolicy.rate) / 100)
    result.tax = makePrice(Math.max(0, taxAmount), currency)
    result.estimatedTotal = makePrice(
      roundCurrency(result.estimatedTotal.amount + result.tax.amount),
      currency,
    )
    if (options.taxPolicy.label) {
      result.taxLabel = options.taxPolicy.label
    } else {
      result.taxLabel = `Estimated tax (${options.taxPolicy.rate}%)`
    }
  }

  return result
}

export function sortCart(
  items: CartItem[],
  sort: 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'quantity',
): CartItem[] {
  const copy = [...items]
  switch (sort) {
    case 'recently_added':
      return copy.sort((a, b) => (a.addedAt < b.addedAt ? 1 : a.addedAt > b.addedAt ? -1 : 0))
    case 'price_asc':
      return copy.sort((a, b) => a.price.amount - b.price.amount)
    case 'price_desc':
      return copy.sort((a, b) => b.price.amount - a.price.amount)
    case 'name':
      return copy.sort((a, b) => a.name.localeCompare(b.name))
    case 'quantity':
      return copy.sort((a, b) => b.quantity - a.quantity)
  }
}

export function filterCart(
  items: CartItem[],
  filter: 'all' | 'in_stock' | 'on_sale',
): CartItem[] {
  switch (filter) {
    case 'all':
      return items
    case 'in_stock':
      return items.filter(i => i.inStock)
    case 'on_sale':
      return items.filter(
        i => i.compareAtPrice !== undefined && i.compareAtPrice.amount > i.price.amount,
      )
  }
}
