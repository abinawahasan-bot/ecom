import type { FaqCategory, FaqItem, FaqSearchLogEntry, FaqStore } from './faq-types'

export function createFaqStore(): FaqStore {
  return { items: new Map(), categories: new Map(), sequence: 0, categorySequence: 0, searchLog: [], auditLog: [] }
}

export function getFaqItemById(store: FaqStore, id: string): FaqItem | undefined { return store.items.get(id) }
export function getFaqCategoryById(store: FaqStore, id: string): FaqCategory | undefined { return store.categories.get(id) }
export function getFaqCategoryByCode(store: FaqStore, code: string): FaqCategory | undefined {
  for (const c of store.categories.values()) if (c.code === code) return c
  return undefined
}

export function listAllFaqItems(store: FaqStore): FaqItem[] {
  return Array.from(store.items.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
}
export function listAllFaqCategories(store: FaqStore): FaqCategory[] {
  return Array.from(store.categories.values()).sort((a, b) => a.order - b.order || a.label.localeCompare(b.label))
}
export function listPublishedFaqItems(store: FaqStore): FaqItem[] {
  return listAllFaqItems(store).filter((i) => i.status === 'published')
}
export function listFaqItemsByCategory(store: FaqStore, categoryId: string): FaqItem[] {
  return listAllFaqItems(store).filter((i) => i.categoryId === categoryId)
}
export function listFaqItemsByStatus(store: FaqStore, status: string): FaqItem[] {
  return listAllFaqItems(store).filter((i) => i.status === status)
}
export function listFaqCategoriesByParent(store: FaqStore, parentId: string | undefined): FaqCategory[] {
  return listAllFaqCategories(store).filter((c) => c.parentId === parentId)
}
export function listTopFaqItemsByViews(store: FaqStore, limit: number): FaqItem[] {
  return listAllFaqItems(store).sort((a, b) => b.viewCount - a.viewCount).slice(0, limit)
}
export function listTopFaqItemsByHelpful(store: FaqStore, limit: number): FaqItem[] {
  return listAllFaqItems(store)
    .filter((i) => i.helpfulCount + i.notHelpfulCount > 0)
    .sort((a, b) => (b.helpfulCount / Math.max(1, b.helpfulCount + b.notHelpfulCount)) - (a.helpfulCount / Math.max(1, a.helpfulCount + a.notHelpfulCount)))
    .slice(0, limit)
}
export function listTopSearchTerms(store: FaqStore, limit: number): { term: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const e of store.searchLog) {
    const t = e.term.toLowerCase().trim()
    if (t.length === 0) continue
    counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([term, count]) => ({ term, count })).sort((a, b) => b.count - a.count).slice(0, limit)
}
export function listZeroResultSearches(store: FaqStore, limit: number): { term: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const e of store.searchLog) {
    if (e.resultCount > 0) continue
    const t = e.term.toLowerCase().trim()
    if (t.length === 0) continue
    counts.set(t, (counts.get(t) ?? 0) + 1)
  }
  return Array.from(counts.entries()).map(([term, count]) => ({ term, count })).sort((a, b) => b.count - a.count).slice(0, limit)
}

export function nextFaqItemSequence(store: FaqStore): number { store.sequence += 1; return store.sequence }
export function nextFaqCategorySequence(store: FaqStore): number { store.categorySequence += 1; return store.categorySequence }

export function appendFaqAudit(store: FaqStore, type: string, payload: FaqStore['auditLog'][number]['payload']): void {
  store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, type, payload, occurredAt: new Date().toISOString() })
}
export function appendFaqSearchLog(store: FaqStore, entry: Omit<FaqSearchLogEntry, 'id' | 'occurredAt'>): void {
  store.searchLog.push({ id: `qlog_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, occurredAt: new Date().toISOString(), ...entry })
}
