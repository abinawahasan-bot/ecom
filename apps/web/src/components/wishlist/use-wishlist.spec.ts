import { describe, it, expect, beforeEach, vi } from 'vitest'
import { renderHook, act } from '@testing-library/react'
import { useWishlist } from './use-wishlist'
import { useWishlistStore } from './wishlist-store'
import { sampleWishlistItemInputs } from './sample-data'

const AURA = sampleWishlistItemInputs[0]!
const TUNDRA = sampleWishlistItemInputs[1]!

describe('useWishlist', () => {
  beforeEach(() => {
    act(() => {
      useWishlistStore.getState().clear()
    })
  })

  it('returns empty list initially', () => {
    const { result } = renderHook(() => useWishlist())
    expect(result.current.items).toEqual([])
    expect(result.current.count).toBe(0)
  })

  it('adds and returns updated items', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
    })
    expect(result.current.items.length).toBe(1)
    expect(result.current.count).toBe(1)
    expect(result.current.has('aura-sweater')).toBe(true)
  })

  it('toggles a product', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.toggle(AURA)
    })
    expect(result.current.has('aura-sweater')).toBe(true)
    act(() => {
      result.current.toggle(AURA)
    })
    expect(result.current.has('aura-sweater')).toBe(false)
  })

  it('removes a product', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.remove('aura-sweater')
    })
    expect(result.current.has('aura-sweater')).toBe(false)
  })

  it('removes many products', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.add(TUNDRA)
    })
    let removed = 0
    act(() => {
      removed = result.current.removeMany(['aura-sweater', 'tundra-coat'])
    })
    expect(removed).toBe(2)
  })

  it('clears all items', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.add(TUNDRA)
      result.current.clear()
    })
    expect(result.current.items.length).toBe(0)
  })

  it('sorts items', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.add(TUNDRA)
    })
    const sorted = result.current.sort('price_asc')
    expect(sorted[0]!.productId).toBe('aura-sweater')
  })

  it('filters items', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.add(TUNDRA)
    })
    expect(result.current.filter('in_stock').length).toBe(2)
    expect(result.current.filter('all').length).toBe(2)
  })

  it('updates note', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
      result.current.updateNote('aura-sweater', 'gift idea')
    })
    expect(result.current.items[0]!.note).toBe('gift idea')
  })

  it('isInWishlist is an alias of has', () => {
    const { result } = renderHook(() => useWishlist())
    act(() => {
      result.current.add(AURA)
    })
    expect(result.current.isInWishlist('aura-sweater')).toBe(true)
  })

  it('subscribes to store changes', () => {
    const { result } = renderHook(() => useWishlist())
    const spy = vi.fn()
    void spy
    expect(result.current.items.length).toBe(0)
    act(() => {
      useWishlistStore.getState().add(AURA)
    })
    expect(result.current.items.length).toBe(1)
  })
})
