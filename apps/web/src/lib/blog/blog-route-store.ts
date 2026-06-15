import { createBlogStore } from './blog-store'
import type { BlogStore } from './blog-types'

let _store: BlogStore | null = null

export function getBlogRouteStore(): BlogStore {
  if (!_store) {
    _store = createBlogStore()
  }
  return _store
}

export function setBlogRouteStore(store: BlogStore): void {
  _store = store
}

export function resetBlogRouteStore(): void {
  _store = null
}
