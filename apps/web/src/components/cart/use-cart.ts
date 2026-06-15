'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'
import {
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
  type BuildSummaryOptions,
} from './cart-store'
import type {
  CartItem,
  CartItemInput,
  CartLine,
  CartSort,
  CartSummary,
} from './cart-types'

export interface UseCartResult {
  items: CartItem[]
  count: number
  itemCount: number
  lines: CartLine[]
  has: (lineId: string) => boolean
  isInCart: (lineId: string) => boolean
  isProductInCart: (productId: string) => boolean
  getItem: (lineId: string) => CartItem | undefined
  getItemByProductVariant: (productId: string, variantId: string) => CartItem | undefined
  add: (input: CartItemInput) => 'added' | 'merged'
  remove: (lineId: string) => boolean
  removeMany: (lineIds: string[]) => number
  removeByProduct: (productId: string) => number
  updateQuantity: (lineId: string, quantity: number) => 'updated' | 'removed' | 'invalid'
  updateVariant: (lineId: string, variantId: string, variant: CartItem['variant']) => 'updated' | 'merged' | 'invalid'
  updateNote: (lineId: string, note: string) => void
  clear: () => void
  sort: (sort: CartSort) => CartItem[]
  filter: (filter: 'all' | 'in_stock' | 'on_sale') => CartItem[]
  summary: (options?: BuildSummaryOptions) => CartSummary
  hydrated: boolean
}

export function useCart(): UseCartResult {
  const subscribe = useCallback((cb: () => void) => useCartStore.subscribe(cb), [])
  const getSnapshot = useCallback(() => useCartStore.getState(), [])

  useSyncExternalStore(subscribe, getSnapshot, getSnapshot)

  const state = useCartStore.getState()

  const items = useMemo(() => state.items, [state.items])
  const count = useMemo(() => getCartCount(state), [state.items])
  const itemCount = useMemo(() => getCartItemCount(state), [state.items])
  const lines = useMemo(() => buildLines(items), [items])

  const has = useCallback((lineId: string) => isInCart(state, lineId), [state.items])
  const getItem = useCallback(
    (lineId: string) => getCartItem(state, lineId),
    [state.items],
  )
  const getItemByProductVariant = useCallback(
    (productId: string, variantId: string) => getCartItemByProductVariant(state, productId, variantId),
    [state.items],
  )

  const add = useCallback((input: CartItemInput) => state.add(input), [state])
  const remove = useCallback((lineId: string) => state.remove(lineId), [state])
  const removeMany = useCallback((lineIds: string[]) => state.removeMany(lineIds), [state])
  const removeByProduct = useCallback(
    (productId: string) => state.removeByProduct(productId),
    [state],
  )
  const updateQuantity = useCallback(
    (lineId: string, quantity: number) => state.updateQuantity(lineId, quantity),
    [state],
  )
  const updateVariant = useCallback(
    (lineId: string, variantId: string, variant: CartItem['variant']) =>
      state.updateVariant(lineId, variantId, variant),
    [state],
  )
  const updateNote = useCallback(
    (lineId: string, note: string) => state.updateNote(lineId, note),
    [state],
  )
  const clear = useCallback(() => state.clear(), [state])

  const sort = useCallback(
    (sortBy: CartSort) => sortCart(items, sortBy),
    [items],
  )
  const filter = useCallback(
    (filterBy: 'all' | 'in_stock' | 'on_sale') => filterCart(items, filterBy),
    [items],
  )
  const summary = useCallback(
    (options: BuildSummaryOptions = {}) => buildSummary(items, options),
    [items],
  )

  return {
    items,
    count,
    itemCount,
    lines,
    has,
    isInCart: has,
    isProductInCart: useCallback(
      (productId: string) => isProductInCart(state, productId),
      [state.items],
    ),
    getItem,
    getItemByProductVariant,
    add,
    remove,
    removeMany,
    removeByProduct,
    updateQuantity,
    updateVariant,
    updateNote,
    clear,
    sort,
    filter,
    summary,
    hydrated: state.hydrated,
  }
}
