import type { BlogAuditEntry, BlogCategoryRecord, BlogComment, BlogPost, BlogStore } from './blog-types'

export function createBlogStore(): BlogStore {
  return {
    categories: new Map(),
    posts: new Map(),
    comments: new Map(),
    categorySequence: 0,
    postSequence: 0,
    commentSequence: 0,
    auditLog: [],
  }
}

export function getCategoryById(store: BlogStore, id: string): BlogCategoryRecord | undefined {
  return store.categories.get(id)
}

export function getCategoryByCode(store: BlogStore, code: string): BlogCategoryRecord | undefined {
  for (const c of store.categories.values()) if (c.code === code) return c
  return undefined
}

export function getCategoryBySlug(store: BlogStore, slug: string): BlogCategoryRecord | undefined {
  for (const c of store.categories.values()) if (c.slug === slug) return c
  return undefined
}

export function getPostById(store: BlogStore, id: string): BlogPost | undefined {
  return store.posts.get(id)
}

export function getPostBySlug(store: BlogStore, slug: string): BlogPost | undefined {
  for (const p of store.posts.values()) if (p.slug === slug) return p
  return undefined
}

export function getCommentById(store: BlogStore, id: string): BlogComment | undefined {
  return store.comments.get(id)
}

export function listCategories(store: BlogStore, includeInactive: boolean = false): BlogCategoryRecord[] {
  const all = Array.from(store.categories.values())
  const filtered = includeInactive ? all : all.filter((c) => c.active)
  return filtered.sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id))
}

export function listAllCategories(store: BlogStore): BlogCategoryRecord[] {
  return Array.from(store.categories.values()).sort((a, b) => a.displayOrder - b.displayOrder || a.id.localeCompare(b.id))
}

export function listPosts(store: BlogStore, includeNonPublished: boolean = false): BlogPost[] {
  const all = Array.from(store.posts.values())
  const filtered = includeNonPublished ? all : all.filter((p) => p.status === 'published')
  return filtered.sort((a, b) => (b.publishedAt ?? b.createdAt).localeCompare(a.publishedAt ?? a.createdAt) || b.id.localeCompare(a.id))
}

export function listAllPosts(store: BlogStore): BlogPost[] {
  return Array.from(store.posts.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
}

export function listPostsByCategory(store: BlogStore, categoryCode: string): BlogPost[] {
  return listAllPosts(store).filter((p) => p.categoryCode === categoryCode)
}

export function listPostsByTag(store: BlogStore, tag: string): BlogPost[] {
  return listAllPosts(store).filter((p) => p.tags.includes(tag))
}

export function listCommentsByPost(store: BlogStore, postId: string): BlogComment[] {
  return Array.from(store.comments.values())
    .filter((c) => c.postId === postId)
    .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id))
}

export function listCommentsByStatus(store: BlogStore, status: string): BlogComment[] {
  return Array.from(store.comments.values()).filter((c) => c.status === status)
}

export function listAllComments(store: BlogStore): BlogComment[] {
  return Array.from(store.comments.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt) || b.id.localeCompare(a.id))
}

export function nextCategorySequence(store: BlogStore): number {
  store.categorySequence += 1
  return store.categorySequence
}

export function nextPostSequence(store: BlogStore): number {
  store.postSequence += 1
  return store.postSequence
}

export function nextCommentSequence(store: BlogStore): number {
  store.commentSequence += 1
  return store.commentSequence
}

export function appendBlogEvent(store: BlogStore, type: string, payload: BlogAuditEntry['payload']): void {
  store.auditLog.push({
    id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    occurredAt: new Date().toISOString(),
  })
}
