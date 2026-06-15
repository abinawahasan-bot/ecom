import { createFaqStore } from './faq-store'
import type { FaqStore } from './faq-types'

let _store: FaqStore | null = null
export function getFaqRouteStore(): FaqStore {
  if (!_store) _store = createFaqStore()
  return _store
}
export function setFaqRouteStore(s: FaqStore): void { _store = s }
export function resetFaqRouteStore(): void { _store = null }
