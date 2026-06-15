import { createRecommendationStore } from './recommendation-store'
import type { RecommendationStore } from './recommendation-types'

let _store: RecommendationStore | null = null

export function getRecommendationRouteStore(): RecommendationStore {
  if (!_store) {
    _store = createRecommendationStore()
  }
  return _store
}

export function setRecommendationRouteStore(store: RecommendationStore): void {
  _store = store
}

export function resetRecommendationRouteStore(): void {
  _store = null
}
