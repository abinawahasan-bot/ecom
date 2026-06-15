import { createPagesStore } from './pages-store'
import type { StaticPageStore } from './pages-types'

let _store: StaticPageStore | null = null
export function getPagesRouteStore(): StaticPageStore {
  if (!_store) _store = createPagesStore()
  return _store
}
export function setPagesRouteStore(s: StaticPageStore): void { _store = s }
export function resetPagesRouteStore(): void { _store = null }
