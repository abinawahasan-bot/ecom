import { createAnalyticsStore } from './analytics-store'
import type { AnalyticsStore } from './analytics-types'

let _store: AnalyticsStore | null = null
export function getAnalyticsRouteStore(): AnalyticsStore {
  if (!_store) _store = createAnalyticsStore()
  return _store
}
export function setAnalyticsRouteStore(s: AnalyticsStore): void { _store = s }
export function resetAnalyticsRouteStore(): void { _store = null }
