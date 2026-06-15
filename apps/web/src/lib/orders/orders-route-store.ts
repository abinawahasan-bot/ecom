import { createOrdersStore } from './orders-store'
import type { OrderStore } from './orders-types'

let _store: OrderStore | null = null
export function getOrdersRouteStore(): OrderStore { if (!_store) _store = createOrdersStore(); return _store }
export function setOrdersRouteStore(s: OrderStore): void { _store = s }
export function resetOrdersRouteStore(): void { _store = null }
