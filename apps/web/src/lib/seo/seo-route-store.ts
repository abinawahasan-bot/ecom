import type { SeoRouteStore } from './seo-types'

let instance: SeoRouteStore | null = null

export function getSeoRouteStore(): SeoRouteStore {
  if (!instance) {
    instance = {
      redirects: new Map(),
      redirectSequence: 0,
    }
  }
  return instance
}

export function resetSeoRouteStore(): void {
  instance = null
}
