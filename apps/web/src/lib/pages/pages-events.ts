import { appendPagesAudit } from './pages-store'
import type { StaticPageStore } from './pages-types'

export type PagesEventType =
  | 'pages.page_created' | 'pages.page_updated' | 'pages.page_deleted'
  | 'pages.status_changed' | 'pages.view_tracked' | 'pages.share_tracked' | 'pages.searched'

export const PAGES_EVENT_TYPES: readonly PagesEventType[] = [
  'pages.page_created', 'pages.page_updated', 'pages.page_deleted',
  'pages.status_changed', 'pages.view_tracked', 'pages.share_tracked', 'pages.searched',
]

export function publishPagesEvent(store: StaticPageStore, type: PagesEventType, payload: Record<string, string | number | boolean | undefined>): void {
  appendPagesAudit(store, type, payload)
}
