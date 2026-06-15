import { appendBannerEvent } from './banner-store'
import type { BannerStore } from './banner-types'

export type BannerEventType =
  | 'banner.created'
  | 'banner.updated'
  | 'banner.deleted'
  | 'banner.activated'
  | 'banner.paused'
  | 'banner.archived'
  | 'banner.scheduled'
  | 'banner.expired'
  | 'banner.status_changed'
  | 'banner.viewed'
  | 'banner.clicked'
  | 'banner.converted'

export const BANNER_EVENT_TYPES: readonly BannerEventType[] = [
  'banner.created',
  'banner.updated',
  'banner.deleted',
  'banner.activated',
  'banner.paused',
  'banner.archived',
  'banner.scheduled',
  'banner.expired',
  'banner.status_changed',
  'banner.viewed',
  'banner.clicked',
  'banner.converted',
]

export interface BannerEvent {
  type: BannerEventType
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export function publishBannerEvent(store: BannerStore, type: BannerEventType, payload: BannerEvent['payload']): void {
  appendBannerEvent(store, type, payload)
}
