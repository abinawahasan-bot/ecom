'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'
import {
  filterWishlist,
  getWishlistCount,
  isInWishlist,
  sortWishlist,
  useWishlistStore,
} from './wishlist-store'
import type { WishlistItem, WishlistItemInput } from './wishlist-types'

export interface UseWishlistResult {
  items: WishlistItem[]
  count: number
  has: (productId: string) => boolean
  isInWishlist: (productId: string) => boolean
  add: (input: WishlistItemInput) => 'added' | 'exists'
  remove: (productId: string) => boolean
  removeMany: (productIds: string[]) => number
  toggle: (input: WishlistItemInput) => 'added' | 'removed' | 'exists'
  clear: () => void
  updateNote: (productId: string, note: string) => void
  sort: (sort: 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'stock') => WishlistItem[]
  filter: (filter: 'all' | 'in_stock' | 'on_sale') => WishlistItem[]
  hydrated: boolean
}

export function useWishlist(): UseWishlistResult {
  const subscribe = useCallback(
    (cb: () => void) => useWishlistStore.subscribe(cb),
    [],
  )
  const getSnapshot = useCallback(() => useWishlistStore.getState(), [])

  useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const state = useWishlistStore.getState()

  const items = useMemo(() => state.items, [state.items])
  const count = useMemo(() => getWishlistCount(state), [state.items])
  const has = useCallback(
    (productId: string) => isInWishlist(state, productId),
    [state.items],
  )
  const add = useCallback((input: WishlistItemInput) => state.add(input), [state])
  const remove = useCallback((productId: string) => state.remove(productId), [state])
  const removeMany = useCallback((productIds: string[]) => state.removeMany(productIds), [state])
  const toggle = useCallback((input: WishlistItemInput) => state.toggle(input), [state])
  const clear = useCallback(() => state.clear(), [state])
  const updateNote = useCallback(
    (productId: string, note: string) => state.updateNote(productId, note),
    [state],
  )
  const sort = useCallback(
    (sortBy: 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'stock') =>
      sortWishlist(items, sortBy),
    [items],
  )
  const filter = useCallback(
    (filterBy: 'all' | 'in_stock' | 'on_sale') => filterWishlist(items, filterBy),
    [items],
  )

  return {
    items,
    count,
    has,
    isInWishlist: has,
    add,
    remove,
    removeMany,
    toggle,
    clear,
    updateNote,
    sort,
    filter,
    hydrated: state.hydrated,
  }
}
