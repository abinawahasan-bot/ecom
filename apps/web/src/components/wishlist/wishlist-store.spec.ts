import { describe, it, expect, beforeEach } from 'vitest'
import { act } from '@testing-library/react'
import {
  useWishlistStore,
  getWishlistCount,
  isInWishlist,
  getWishlistItem,
  sortWishlist,
  filterWishlist,
} from './wishlist-store'
import { sampleWishlistItemInputs } from './sample-data'

const AURA = sampleWishlistItemInputs[0]!
const TUNDRA = sampleWishlistItemInputs[1]!
const GLACIER = sampleWishlistItemInputs[2]!

describe('wishlist-store', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
    })
  })

  it('starts with empty items', () => {
    expect(useWishlistStore.getState().items).toEqual([])
  })

  it('adds an item', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    expect(useWishlistStore.getState().items.length).toBe(1)
    expect(useWishlistStore.getState().items[0]!.productId).toBe('aura-sweater')
  })

  it('returns "exists" when adding the same product', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    let result: 'added' | 'exists' = 'added'
    act(() => {
      result = useWishlistStore.getState().add(AURA)
    })
    expect(result).toBe('exists')
    expect(useWishlistStore.getState().items.length).toBe(1)
  })

  it('removes a single item by productId', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().add(TUNDRA)
    })
    let removed = false
    act(() => {
      removed = useWishlistStore.getState().remove('aura-sweater')
    })
    expect(removed).toBe(true)
    expect(useWishlistStore.getState().items.length).toBe(1)
    expect(useWishlistStore.getState().items[0]!.productId).toBe('tundra-coat')
  })

  it('returns false when removing a non-existent product', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    let removed = false
    act(() => {
      removed = useWishlistStore.getState().remove('nope')
    })
    expect(removed).toBe(false)
  })

  it('removes many products at once', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().add(TUNDRA)
      useWishlistStore.getState().add(GLACIER)
    })
    let count = 0
    act(() => {
      count = useWishlistStore.getState().removeMany(['aura-sweater', 'glacier-tee'])
    })
    expect(count).toBe(2)
    expect(useWishlistStore.getState().items.length).toBe(1)
  })

  it('toggles a product', () => {
    act(() => {
      useWishlistStore.getState().toggle(AURA)
    })
    expect(useWishlistStore.getState().items.length).toBe(1)
    let result: 'added' | 'removed' | 'exists' = 'added'
    act(() => {
      result = useWishlistStore.getState().toggle(AURA)
    })
    expect(result).toBe('removed')
    expect(useWishlistStore.getState().items.length).toBe(0)
  })

  it('checks whether a product is in the wishlist', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    expect(useWishlistStore.getState().has('aura-sweater')).toBe(true)
    expect(useWishlistStore.getState().has('other')).toBe(false)
  })

  it('clears all items', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().add(TUNDRA)
      useWishlistStore.getState().clear()
    })
    expect(useWishlistStore.getState().items.length).toBe(0)
  })

  it('updates a note for an item', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().updateNote('aura-sweater', 'birthday gift')
    })
    expect(useWishlistStore.getState().items[0]!.note).toBe('birthday gift')
  })

  it('preserves optional fields when added', () => {
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    const item = useWishlistStore.getState().items[0]!
    expect(item.lowStock).toBe(true)
    expect(item.availableCount).toBe(3)
    expect(item.compareAtPrice).toEqual(AURA.compareAtPrice)
  })
})

describe('wishlist-store helpers', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
      useWishlistStore.getState().add(AURA)
      useWishlistStore.getState().add(TUNDRA)
      useWishlistStore.getState().add(GLACIER)
    })
  })

  it('getWishlistCount returns item count', () => {
    expect(getWishlistCount(useWishlistStore.getState())).toBe(3)
  })

  it('isInWishlist checks membership', () => {
    expect(isInWishlist(useWishlistStore.getState(), 'aura-sweater')).toBe(true)
    expect(isInWishlist(useWishlistStore.getState(), 'nope')).toBe(false)
  })

  it('getWishlistItem returns the item or undefined', () => {
    expect(getWishlistItem(useWishlistStore.getState(), 'aura-sweater')).toBeDefined()
    expect(getWishlistItem(useWishlistStore.getState(), 'nope')).toBeUndefined()
  })

  it('sortWishlist sorts by price ascending', () => {
    const items = useWishlistStore.getState().items
    const sorted = sortWishlist(items, 'price_asc')
    expect(sorted[0]!.productId).toBe('glacier-tee')
  })

  it('sortWishlist sorts by name', () => {
    const items = useWishlistStore.getState().items
    const sorted = sortWishlist(items, 'name')
    expect(sorted[0]!.name).toBe('Aura Sweater')
  })

  it('sortWishlist sorts in-stock first', () => {
    const items = useWishlistStore.getState().items
    const sorted = sortWishlist(items, 'stock')
    expect(sorted[0]!.inStock).toBe(true)
    expect(sorted[sorted.length - 1]!.inStock).toBe(false)
  })

  it('filterWishlist filters by stock', () => {
    const items = useWishlistStore.getState().items
    expect(filterWishlist(items, 'in_stock').length).toBe(2)
    expect(filterWishlist(items, 'all').length).toBe(3)
  })

  it('filterWishlist filters by on-sale', () => {
    const items = useWishlistStore.getState().items
    expect(filterWishlist(items, 'on_sale').length).toBe(2)
  })
})
