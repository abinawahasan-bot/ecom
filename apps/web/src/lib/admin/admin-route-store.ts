import { createAdminStore } from './admin-store'
import type { AdminStore } from './admin-types'

let _store: AdminStore | null = null
export function getAdminRouteStore(): AdminStore {
  if (!_store) _store = createAdminStore()
  return _store
}
export function setAdminRouteStore(s: AdminStore): void { _store = s }
export function resetAdminRouteStore(): void { _store = null }
