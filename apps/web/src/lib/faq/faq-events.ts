import { appendFaqAudit } from './faq-store'
import type { FaqStore } from './faq-types'

export type FaqEventType =
  | 'faq.item_created' | 'faq.item_updated' | 'faq.item_deleted'
  | 'faq.category_created' | 'faq.category_updated' | 'faq.category_deleted'
  | 'faq.status_changed' | 'faq.view_tracked' | 'faq.helpful_voted' | 'faq.searched'

export const FAQ_EVENT_TYPES: readonly FaqEventType[] = [
  'faq.item_created', 'faq.item_updated', 'faq.item_deleted',
  'faq.category_created', 'faq.category_updated', 'faq.category_deleted',
  'faq.status_changed', 'faq.view_tracked', 'faq.helpful_voted', 'faq.searched',
]

export function publishFaqEvent(store: FaqStore, type: FaqEventType, payload: Record<string, string | number | boolean | undefined>): void {
  appendFaqAudit(store, type, payload)
}
