import { appendBlogEvent } from './blog-store'
import type { BlogStore } from './blog-types'

export type BlogEventType =
  | 'category.created'
  | 'category.updated'
  | 'category.deleted'
  | 'post.created'
  | 'post.updated'
  | 'post.deleted'
  | 'post.published'
  | 'post.scheduled'
  | 'post.archived'
  | 'post.viewed'
  | 'comment.created'
  | 'comment.updated'
  | 'comment.deleted'
  | 'comment.approved'
  | 'comment.rejected'
  | 'comment.spam'

export const BLOG_EVENT_TYPES: readonly BlogEventType[] = [
  'category.created',
  'category.updated',
  'category.deleted',
  'post.created',
  'post.updated',
  'post.deleted',
  'post.published',
  'post.scheduled',
  'post.archived',
  'post.viewed',
  'comment.created',
  'comment.updated',
  'comment.deleted',
  'comment.approved',
  'comment.rejected',
  'comment.spam',
]

export interface BlogEvent {
  type: BlogEventType
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export function publishBlogEvent(store: BlogStore, type: BlogEventType, payload: BlogEvent['payload']): void {
  appendBlogEvent(store, type, payload)
}
