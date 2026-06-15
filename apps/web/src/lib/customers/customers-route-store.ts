import { createCustomersStore } from './customers-store'
import type { CustomerStore } from './customers-types'

let _store: CustomerStore | null = null
export function getCustomersRouteStore(): CustomerStore { if (!_store) _store = createCustomersStore(); return _store }
export function setCustomersRouteStore(s: CustomerStore): void { _store = s }
export function resetCustomersRouteStore(): void { _store = null }
