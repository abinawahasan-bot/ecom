import type { StaticPage, StaticPageStore } from './pages-types'

export function createPagesStore(): StaticPageStore { return { pages: new Map(), sequence: 0, auditLog: [] } }
export function getStaticPageById(store: StaticPageStore, id: string): StaticPage | undefined { return store.pages.get(id) }
export function getStaticPageBySlug(store: StaticPageStore, slug: string): StaticPage | undefined { for (const p of store.pages.values()) if (p.slug === slug) return p; return undefined }
export function listAllStaticPages(store: StaticPageStore): StaticPage[] { return Array.from(store.pages.values()).sort((a, b) => b.updatedAt.localeCompare(a.updatedAt)) }
export function listPublishedStaticPages(store: StaticPageStore): StaticPage[] { return listAllStaticPages(store).filter((p) => p.status === 'published') }
export function listStaticPagesByStatus(store: StaticPageStore, status: string): StaticPage[] { return listAllStaticPages(store).filter((p) => p.status === status) }
export function listStaticPagesByTemplate(store: StaticPageStore, template: string): StaticPage[] { return listAllStaticPages(store).filter((p) => p.template === template) }
export function listStaticPagesByParent(store: StaticPageStore, parentId: string | undefined): StaticPage[] { return listAllStaticPages(store).filter((p) => p.parentId === parentId) }
export function listTopStaticPagesByViews(store: StaticPageStore, limit: number): StaticPage[] { return listAllStaticPages(store).slice().sort((a, b) => b.viewCount - a.viewCount).slice(0, limit) }
export function listNavigationPages(store: StaticPageStore): StaticPage[] { return listPublishedStaticPages(store).filter((p) => p.parentId === undefined).sort((a, b) => a.title.localeCompare(b.title)) }

export function nextStaticPageSequence(store: StaticPageStore): number { store.sequence += 1; return store.sequence }
export function appendPagesAudit(store: StaticPageStore, type: string, payload: StaticPageStore['auditLog'][number]['payload']): void {
  store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, type, payload, occurredAt: new Date().toISOString() })
}
