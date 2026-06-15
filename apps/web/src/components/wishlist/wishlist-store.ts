'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { WishlistItem, WishlistItemInput } from './wishlist-types'

export interface WishlistState {
  items: WishlistItem[]
  hydrated: boolean
  add: (input: WishlistItemInput) => 'added' | 'exists'
  remove: (productId: string) => boolean
  removeMany: (productIds: string[]) => number
  toggle: (input: WishlistItemInput) => 'added' | 'removed' | 'exists'
  has: (productId: string) => boolean
  clear: () => void
  updateNote: (productId: string, note: string) => void
  setHydrated: (hydrated: boolean) => void
}

const STORAGE_KEY = 'meridian.wishlist.v1'

export const useWishlistStore = create<WishlistState>()(
  persist(
    (set, get) => ({
      items: [],
      hydrated: false,
      add: input => {
        const existing = get().items.find(i => i.productId === input.productId)
        if (existing) return 'exists'
        const item: WishlistItem = {
          id: `wl-${input.productId}`,
          productId: input.productId,
          slug: input.slug,
          href: input.href,
          name: input.name,
          brand: input.brand,
          image: input.image,
          price: input.price,
          ...(input.compareAtPrice ? { compareAtPrice: input.compareAtPrice } : {}),
          variants: input.variants,
          addedAt: new Date().toISOString(),
          ...(input.note ? { note: input.note } : {}),
          inStock: input.inStock ?? true,
          ...(input.lowStock ? { lowStock: input.lowStock } : {}),
          ...(input.availableCount !== undefined ? { availableCount: input.availableCount } : {}),
          categories: input.categories ?? [],
        }
        set({ items: [item, ...get().items] })
        return 'added'
      },
      remove: productId => {
        const before = get().items.length
        set({ items: get().items.filter(i => i.productId !== productId) })
        return get().items.length < before
      },
      removeMany: productIds => {
        const set_ = new Set(productIds)
        const before = get().items.length
        set({ items: get().items.filter(i => !set_.has(i.productId)) })
        return before - get().items.length
      },
      toggle: input => {
        const existing = get().items.find(i => i.productId === input.productId)
        if (existing) {
          get().remove(input.productId)
          return 'removed'
        }
        get().add(input)
        return 'added'
      },
      has: productId => get().items.some(i => i.productId === productId),
      clear: () => set({ items: [] }),
      updateNote: (productId, note) => {
        set({
          items: get().items.map(i => (i.productId === productId ? { ...i, note } : i)),
        })
      },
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

export function getWishlistCount(state: WishlistState): number {
  return state.items.length
}

export function isInWishlist(state: WishlistState, productId: string): boolean {
  return state.items.some(i => i.productId === productId)
}

export function getWishlistItem(state: WishlistState, productId: string): WishlistItem | undefined {
  return state.items.find(i => i.productId === productId)
}

export function sortWishlist(
  items: WishlistItem[],
  sort: 'recently_added' | 'price_asc' | 'price_desc' | 'name' | 'stock',
): WishlistItem[] {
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
    case 'stock':
      return copy.sort((a, b) => {
        if (a.inStock && !b.inStock) return -1
        if (!a.inStock && b.inStock) return 1
        return 0
      })
  }
}

export function filterWishlist(
  items: WishlistItem[],
  filter: 'all' | 'in_stock' | 'on_sale',
): WishlistItem[] {
  switch (filter) {
    case 'all':
      return items
    case 'in_stock':
      return items.filter(i => i.inStock)
    case 'on_sale':
      return items.filter(i => i.compareAtPrice !== undefined && i.compareAtPrice.amount > i.price.amount)
  }
}
