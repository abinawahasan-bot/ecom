import { createInventoryStore } from './inventory-store'
import type { InventoryStore } from './inventory-types'

let _store: InventoryStore | null = null
export function getInventoryRouteStore(): InventoryStore { if (!_store) _store = createInventoryStore(); return _store }
export function setInventoryRouteStore(s: InventoryStore): void { _store = s }
export function resetInventoryRouteStore(): void { _store = null }
