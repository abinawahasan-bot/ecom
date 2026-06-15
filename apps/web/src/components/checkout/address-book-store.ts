'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Address } from './checkout-types'

export interface AddressBookState {
  addresses: Address[]
  hydrated: boolean
  add: (address: Address) => void
  update: (id: string, patch: Partial<Address>) => boolean
  remove: (id: string) => boolean
  setDefault: (id: string) => boolean
  clear: () => void
  getById: (id: string) => Address | undefined
  setHydrated: (hydrated: boolean) => void
}

const STORAGE_KEY = 'meridian.address-book.v1'

export const useAddressBookStore = create<AddressBookState>()(
  persist(
    (set, get) => ({
      addresses: [],
      hydrated: false,
      add: address => {
        const next = address.isDefault
          ? [...get().addresses.map(a => ({ ...a, isDefault: false })), address]
          : [...get().addresses, address]
        set({ addresses: next })
      },
      update: (id, patch) => {
        const before = get().addresses
        if (!before.some(a => a.id === id)) return false
        const next = patch.isDefault
          ? before.map(a => ({ ...a, ...(a.id === id ? patch : {}), isDefault: a.id === id }))
          : before.map(a => (a.id === id ? { ...a, ...patch } : a))
        set({ addresses: next })
        return true
      },
      remove: id => {
        const before = get().addresses
        const next = before.filter(a => a.id !== id)
        if (next.length === before.length) return false
        set({ addresses: next })
        return true
      },
      setDefault: id => {
        const before = get().addresses
        if (!before.some(a => a.id === id)) return false
        set({ addresses: before.map(a => ({ ...a, isDefault: a.id === id })) })
        return true
      },
      clear: () => set({ addresses: [] }),
      getById: id => get().addresses.find(a => a.id === id),
      setHydrated: hydrated => set({ hydrated }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      partialize: state => ({ addresses: state.addresses }),
      onRehydrateStorage: () => state => {
        state?.setHydrated(true)
      },
      version: 1,
    },
  ),
)

export function getDefaultShippingAddress(state: AddressBookState): Address | undefined {
  return state.addresses.find(a => a.isDefault && (a.type === 'shipping' || a.type === 'both'))
    ?? state.addresses.find(a => a.type === 'shipping' || a.type === 'both')
    ?? state.addresses[0]
}

export function getDefaultBillingAddress(state: AddressBookState): Address | undefined {
  return state.addresses.find(a => a.isDefault && (a.type === 'billing' || a.type === 'both'))
    ?? state.addresses.find(a => a.type === 'billing' || a.type === 'both')
    ?? state.addresses[0]
}

export function generateAddressId(): string {
  return `addr-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}
