import { describe, it, expect, beforeEach } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useCart } from './use-cart'
import { useCartStore } from './cart-store'
import { sampleCartItemInputs } from './sample-data'
import type { CartItem, CartItemInput } from './cart-types'

const STORAGE_KEY = 'meridian.cart.v1'

function inputAt(index: number): CartItemInput {
  const item = sampleCartItemInputs[index]
  if (!item) throw new Error(`sampleCartItemInputs[${index}] missing`)
  return item
}

function firstItem(items: CartItem[]): CartItem {
  const item = items[0]
  if (!item) throw new Error('expected first item')
  return item
}

function resetStore(): void {
  useCartStore.setState({ items: [], hydrated: false })
  if (typeof localStorage !== 'undefined') {
    localStorage.removeItem(STORAGE_KEY)
  }
}

describe('useCart', () => {
  beforeEach(() => {
    resetStore()
  })

  it('returns initial empty cart', () => {
    const { result } = renderHook(() => useCart())
    expect(result.current.items).toEqual([])
    expect(result.current.count).toBe(0)
    expect(result.current.itemCount).toBe(0)
  })

  it('adds and reads items', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    expect(result.current.items).toHaveLength(1)
    expect(result.current.count).toBe(1)
    expect(result.current.itemCount).toBe(1)
  })

  it('removes a line', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    const lineId = firstItem(result.current.items).id
    act(() => {
      result.current.remove(lineId)
    })
    expect(result.current.items).toHaveLength(0)
  })

  it('updates quantity', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    const lineId = firstItem(result.current.items).id
    act(() => {
      result.current.updateQuantity(lineId, 5)
    })
    expect(firstItem(result.current.items).quantity).toBe(5)
  })

  it('removes many', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
      result.current.add(inputAt(1))
      result.current.add(inputAt(2))
    })
    const ids = result.current.items.map(i => i.id)
    const firstId = ids[0]
    const secondId = ids[1]
    if (!firstId || !secondId) throw new Error('expected ids')
    act(() => {
      result.current.removeMany([firstId, secondId])
    })
    expect(result.current.items).toHaveLength(1)
  })

  it('clears all', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
      result.current.add(inputAt(1))
    })
    act(() => {
      result.current.clear()
    })
    expect(result.current.items).toHaveLength(0)
  })

  it('provides lines and summary', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    expect(result.current.lines).toHaveLength(1)
    const summary = result.current.summary()
    expect(summary.subtotal.amount).toBeGreaterThan(0)
  })

  it('checks has/isInCart/isProductInCart', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    const lineId = firstItem(result.current.items).id
    expect(result.current.has(lineId)).toBe(true)
    expect(result.current.isInCart(lineId)).toBe(true)
    expect(result.current.isProductInCart(inputAt(0).productId)).toBe(true)
    expect(result.current.isProductInCart('nope')).toBe(false)
  })

  it('sorts and filters items', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
      result.current.add(inputAt(1))
    })
    const sorted = result.current.sort('price_asc')
    const first = sorted[0]
    const second = sorted[1]
    if (!first || !second) throw new Error('expected sorted items')
    expect(first.price.amount).toBeLessThanOrEqual(second.price.amount)
    const filtered = result.current.filter('in_stock')
    expect(filtered.every(i => i.inStock)).toBe(true)
  })

  it('exposes hydrated flag', () => {
    const { result } = renderHook(() => useCart())
    expect(typeof result.current.hydrated).toBe('boolean')
  })

  it('updates variant', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    const lineId = firstItem(result.current.items).id
    act(() => {
      result.current.updateVariant(
        lineId,
        'v-aura-sweater-charcoal-l',
        { id: 'v-aura-sweater-charcoal-l', label: 'Size', value: 'L' },
      )
    })
    expect(firstItem(result.current.items).variantId).toBe('v-aura-sweater-charcoal-l')
  })

  it('removes by product', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    act(() => {
      result.current.removeByProduct(inputAt(0).productId)
    })
    expect(result.current.items).toHaveLength(0)
  })

  it('updates note', () => {
    const { result } = renderHook(() => useCart())
    act(() => {
      result.current.add(inputAt(0))
    })
    const lineId = firstItem(result.current.items).id
    act(() => {
      result.current.updateNote(lineId, 'gift')
    })
    expect(firstItem(result.current.items).note).toBe('gift')
  })
})
