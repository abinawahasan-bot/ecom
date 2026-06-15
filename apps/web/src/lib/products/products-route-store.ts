import { createProductsStore } from './products-store'
import type { ProductStore } from './products-types'

let _store: ProductStore | null = null
export function getProductsRouteStore(): ProductStore { if (!_store) _store = createProductsStore(); return _store }
export function setProductsRouteStore(s: ProductStore): void { _store = s }
export function resetProductsRouteStore(): void { _store = null }
