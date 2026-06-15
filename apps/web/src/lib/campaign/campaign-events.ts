import { appendCampaignEvent } from './campaign-store'
import type { CampaignStore } from './campaign-types'

export type CampaignEventType =
  | 'campaign.created' | 'campaign.updated' | 'campaign.deleted'
  | 'campaign.activated' | 'campaign.paused' | 'campaign.completed'
  | 'campaign.cancelled' | 'campaign.archived' | 'campaign.scheduled'
  | 'campaign.status_changed'
  | 'campaign.impression_tracked' | 'campaign.click_tracked'
  | 'campaign.conversion_tracked' | 'campaign.spend_tracked'

export const CAMPAIGN_EVENT_TYPES: readonly CampaignEventType[] = [
  'campaign.created', 'campaign.updated', 'campaign.deleted',
  'campaign.activated', 'campaign.paused', 'campaign.completed',
  'campaign.cancelled', 'campaign.archived', 'campaign.scheduled',
  'campaign.status_changed',
  'campaign.impression_tracked', 'campaign.click_tracked',
  'campaign.conversion_tracked', 'campaign.spend_tracked',
]

export function publishCampaignEvent(store: CampaignStore, type: CampaignEventType, payload: Record<string, string | number | boolean | undefined>): void {
  appendCampaignEvent(store, type, payload)
}
