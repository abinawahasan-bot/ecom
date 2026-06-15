import { createBannerStore } from './banner-store'
import type { BannerStore } from './banner-types'

let _store: BannerStore | null = null

export function getBannerRouteStore(): BannerStore {
  if (!_store) _store = createBannerStore()
  return _store
}

export function setBannerRouteStore(store: BannerStore): void {
  _store = store
}

export function resetBannerRouteStore(): void {
  _store = null
}
