'use client'
import { useSyncExternalStore } from 'react'
import { getCustomerDetailView, listCustomerViews, type CustomerClientStore, createCustomerClientStore } from './customers-client-store'

const _client: CustomerClientStore = createCustomerClientStore()
export const customerClient = _client

export function useCustomerList() {
  return useSyncExternalStore(
    (cb) => { const h = setInterval(cb, 50); return () => clearInterval(h) },
    () => listCustomerViews(_client),
    () => [],
  )
}

export function useCustomerView(id: string) {
  return useSyncExternalStore(
    (cb) => { const h = setInterval(cb, 50); return () => clearInterval(h) },
    () => getCustomerDetailView(_client, id),
    () => null,
  )
}
