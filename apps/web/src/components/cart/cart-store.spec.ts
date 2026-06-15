import { describe, it, expect, beforeEach } from 'vitest'
import {
  buildLine,
  buildLines,
  buildSummary,
  filterCart,
  getCartCount,
  getCartItem,
  getCartItemByProductVariant,
  getCartItemCount,
  isInCart,
  isProductInCart,
  sortCart,
  useCartStore,
} from './cart-store'
import { sampleCartItems, sampleCartItemInputs } from './sample-data'
import type { CartItem, CartItemInput } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

function makeInput(overrides: Partial<CartItemInput> = {}): CartItemInput {
  return {
    productId: 'p-test-1',
    variantId: 'v-test-1',
    slug: 'test-1',
    href: '/shop/test-1',
    name: 'Test Item',
    brand: 'MERIDIAN',
    image: { src: '/x.jpg', alt: 'x' },
    price: { amount: 100, currency: 'USD' },
    variant: { id: 'v-test-1', label: 'Size', value: 'M' },
    quantity: 1,
    inStock: true,
    ...overrides,
  }
}

describe('cart-store', () => {
  beforeEach(() => {
    resetStore()
  })

  it('starts with empty items', () => {
    expect(useCartStore.getState().items).toEqual([])
  })

  it('adds a new item', () => {
    const result = useCartStore.getState().add(makeInput())
    expect(result).toBe('added')
    expect(useCartStore.getState().items).toHaveLength(1)
  })

  it('merges quantity when adding existing product+variant', () => {
    useCartStore.getState().add(makeInput({ quantity: 2 }))
    const result = useCartStore.getState().add(makeInput({ quantity: 3 }))
    expect(result).toBe('merged')
    const items = useCartStore.getState().items
    expect(items).toHaveLength(1)
    expect(items[0]?.quantity).toBe(5)
  })

  it('caps merged quantity at maxQuantityPerOrder', () => {
    useCartStore.getState().add(makeInput({ quantity: 8, maxQuantityPerOrder: 10 }))
    useCartStore.getState().add(makeInput({ quantity: 5, maxQuantityPerOrder: 10 }))
    const items = useCartStore.getState().items
    expect(items[0]?.quantity).toBe(10)
  })

  it('removes a line by id', () => {
    useCartStore.getState().add(makeInput())
    const items = useCartStore.getState().items
    const id = items[0]?.id
    if (!id) throw new Error('expected item id')
    const removed = useCartStore.getState().remove(id)
    expect(removed).toBe(true)
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('returns false when removing unknown id', () => {
    expect(useCartStore.getState().remove('nope')).toBe(false)
  })

  it('removes multiple lines', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1' }))
    useCartStore.getState().add(makeInput({ productId: 'b', variantId: '1' }))
    useCartStore.getState().add(makeInput({ productId: 'c', variantId: '1' }))
    const ids = useCartStore.getState().items.map(i => i.id)
    const firstId = ids[0]
    const secondId = ids[1]
    if (!firstId || !secondId) throw new Error('expected item ids')
    const count = useCartStore.getState().removeMany([firstId, secondId])
    expect(count).toBe(2)
    expect(useCartStore.getState().items).toHaveLength(1)
  })

  it('removes by product id', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1' }))
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '2' }))
    useCartStore.getState().add(makeInput({ productId: 'b', variantId: '1' }))
    const count = useCartStore.getState().removeByProduct('a')
    expect(count).toBe(2)
    expect(useCartStore.getState().items).toHaveLength(1)
  })

  it('updates quantity and removes when zero', () => {
    useCartStore.getState().add(makeInput())
    const id = useCartStore.getState().items[0]?.id
    if (!id) throw new Error('expected id')
    expect(useCartStore.getState().updateQuantity(id, 3)).toBe('updated')
    const updated = useCartStore.getState().items[0]
    expect(updated?.quantity).toBe(3)
    expect(useCartStore.getState().updateQuantity(id, 0)).toBe('removed')
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('returns invalid when updating unknown line', () => {
    expect(useCartStore.getState().updateQuantity('nope', 1)).toBe('invalid')
  })

  it('clamps quantity to maxQuantityPerOrder', () => {
    useCartStore.getState().add(makeInput({ quantity: 5, maxQuantityPerOrder: 7 }))
    const id = useCartStore.getState().items[0]?.id
    if (!id) throw new Error('expected id')
    useCartStore.getState().updateQuantity(id, 99)
    const updated = useCartStore.getState().items[0]
    expect(updated?.quantity).toBe(7)
  })

  it('updates variant and merges quantities when conflicts', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1', quantity: 1 }))
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '2', quantity: 1 }))
    const target = useCartStore.getState().items.find(i => i.variantId === '1')
    if (!target) throw new Error('expected target item')
    const result = useCartStore.getState().updateVariant(
      target.id,
      '2',
      { id: '2', label: 'Size', value: 'L' },
    )
    expect(result).toBe('merged')
    expect(useCartStore.getState().items).toHaveLength(1)
    const updated = useCartStore.getState().items[0]
    expect(updated?.quantity).toBe(2)
  })

  it('updates variant without conflict', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1' }))
    const id = useCartStore.getState().items[0]?.id
    if (!id) throw new Error('expected id')
    const result = useCartStore.getState().updateVariant(
      id,
      '2',
      { id: '2', label: 'Size', value: 'L' },
    )
    expect(result).toBe('updated')
    const updated = useCartStore.getState().items[0]
    expect(updated?.variantId).toBe('2')
  })

  it('updates note', () => {
    useCartStore.getState().add(makeInput())
    const id = useCartStore.getState().items[0]?.id
    if (!id) throw new Error('expected id')
    useCartStore.getState().updateNote(id, 'gift wrap please')
    const updated = useCartStore.getState().items[0]
    expect(updated?.note).toBe('gift wrap please')
  })

  it('clears all items', () => {
    useCartStore.getState().add(makeInput())
    useCartStore.getState().clear()
    expect(useCartStore.getState().items).toHaveLength(0)
  })

  it('checks has and hasProduct', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1' }))
    const id = useCartStore.getState().items[0]?.id
    if (!id) throw new Error('expected id')
    expect(isInCart(useCartStore.getState(), id)).toBe(true)
    expect(isProductInCart(useCartStore.getState(), 'a')).toBe(true)
    expect(isProductInCart(useCartStore.getState(), 'z')).toBe(false)
  })

  it('getCartItem and getCartItemByProductVariant', () => {
    useCartStore.getState().add(makeInput({ productId: 'a', variantId: '1' }))
    const item = getCartItem(useCartStore.getState(), 'cart-a-1')
    expect(item?.productId).toBe('a')
    const item2 = getCartItemByProductVariant(useCartStore.getState(), 'a', '1')
    expect(item2?.variantId).toBe('1')
  })

  it('getCartCount and getCartItemCount', () => {
    useCartStore.getState().add(makeInput({ quantity: 3 }))
    useCartStore.getState().add(makeInput({ productId: 'b', variantId: '1', quantity: 2 }))
    expect(getCartCount(useCartStore.getState())).toBe(2)
    expect(getCartItemCount(useCartStore.getState())).toBe(5)
  })
})

describe('cart-store helpers', () => {
  it('buildLine produces correct totals', () => {
    const first = sampleCartItems[0]
    if (!first) throw new Error('sampleCartItems[0] missing')
    const item: CartItem = first
    const line = buildLine(item)
    expect(line.lineId).toBe(item.id)
    expect(line.lineTotal.amount).toBe(item.price.amount * item.quantity)
    expect(line.originalLineTotal.amount).toBe((item.compareAtPrice?.amount ?? item.price.amount) * item.quantity)
  })

  it('buildLines maps items', () => {
    const lines = buildLines(sampleCartItems)
    expect(lines).toHaveLength(sampleCartItems.length)
  })

  it('buildSummary computes subtotal, savings, total', () => {
    const summary = buildSummary(sampleCartItems)
    expect(summary.itemCount).toBeGreaterThan(0)
    expect(summary.subtotal.amount).toBeGreaterThan(0)
    expect(summary.savings.amount).toBeGreaterThan(0)
    expect(summary.estimatedTotal.amount).toBe(summary.subtotal.amount)
  })

  it('buildSummary applies discount', () => {
    const summary = buildSummary(sampleCartItems, {
      discount: { code: 'SAVE10', label: '10% off', type: 'percentage', value: 10, amount: { amount: 0, currency: 'USD' } },
    })
    expect(summary.discount?.code).toBe('SAVE10')
    expect(summary.discountTotal?.amount).toBeGreaterThan(0)
    expect(summary.estimatedTotal.amount).toBeLessThan(summary.subtotal.amount)
  })

  it('buildSummary includes shipping when below threshold', () => {
    const summary = buildSummary(sampleCartItems, {
      shippingPolicy: { threshold: 10000, amount: 9.99, currency: 'USD', free: false, label: 'Standard' },
    })
    expect(summary.shipping?.amount).toBe(9.99)
    expect(summary.shippingFree).toBe(false)
    expect(summary.amountToFreeShipping?.amount).toBeGreaterThan(0)
  })

  it('buildSummary marks free shipping when above threshold', () => {
    const summary = buildSummary(sampleCartItems, {
      shippingPolicy: { threshold: 100, amount: 9.99, currency: 'USD', free: false },
    })
    expect(summary.shippingFree).toBe(true)
    expect(summary.amountToFreeShipping).toBeUndefined()
  })

  it('buildSummary computes tax', () => {
    const summary = buildSummary(sampleCartItems, { taxPolicy: { rate: 8 } })
    expect(summary.tax?.amount).toBeGreaterThan(0)
  })

  it('sortCart sorts by various keys', () => {
    const sorted = sortCart(sampleCartItems, 'price_asc')
    for (let i = 1; i < sorted.length; i++) {
      const cur = sorted[i]
      const prev = sorted[i - 1]
      if (!cur || !prev) throw new Error('expected items')
      expect(cur.price.amount).toBeGreaterThanOrEqual(prev.price.amount)
    }
    const sortedDesc = sortCart(sampleCartItems, 'price_desc')
    for (let i = 1; i < sortedDesc.length; i++) {
      const cur = sortedDesc[i]
      const prev = sortedDesc[i - 1]
      if (!cur || !prev) throw new Error('expected items')
      expect(cur.price.amount).toBeLessThanOrEqual(prev.price.amount)
    }
    const sortedName = sortCart(sampleCartItems, 'name')
    for (let i = 1; i < sortedName.length; i++) {
      const cur = sortedName[i]
      const prev = sortedName[i - 1]
      if (!cur || !prev) throw new Error('expected items')
      expect(cur.name.localeCompare(prev.name)).toBeGreaterThanOrEqual(0)
    }
    const sortedQty = sortCart(sampleCartItems, 'quantity')
    for (let i = 1; i < sortedQty.length; i++) {
      const cur = sortedQty[i]
      const prev = sortedQty[i - 1]
      if (!cur || !prev) throw new Error('expected items')
      expect(cur.quantity).toBeLessThanOrEqual(prev.quantity)
    }
    const sortedRecent = sortCart(sampleCartItems, 'recently_added')
    for (let i = 1; i < sortedRecent.length; i++) {
      const cur = sortedRecent[i]
      const prev = sortedRecent[i - 1]
      if (!cur || !prev) throw new Error('expected items')
      expect(cur.addedAt <= prev.addedAt).toBe(true)
    }
  })

  it('filterCart filters by status', () => {
    expect(filterCart(sampleCartItems, 'all')).toHaveLength(sampleCartItems.length)
    expect(filterCart(sampleCartItems, 'in_stock').length).toBeLessThan(sampleCartItems.length)
    expect(filterCart(sampleCartItems, 'on_sale').length).toBeGreaterThan(0)
  })

  it('sampleCartItemInputs is non-empty', () => {
    expect(sampleCartItemInputs.length).toBeGreaterThan(0)
  })
})
