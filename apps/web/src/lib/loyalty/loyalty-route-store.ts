import { createLoyaltyStore } from './loyalty-store'
import type { LoyaltyStore } from './loyalty-types'

let _store: LoyaltyStore | null = null

export function getLoyaltyRouteStore(): LoyaltyStore {
  if (!_store) {
    _store = createLoyaltyStore()
  }
  return _store
}

export function setLoyaltyRouteStore(store: LoyaltyStore): void {
  _store = store
}

export function resetLoyaltyRouteStore(): void {
  _store = null
}
