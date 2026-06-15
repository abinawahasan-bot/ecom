import type { CampaignChannel, CampaignGoal, CampaignStatus, CampaignType } from './campaign-types'

export const CAMPAIGN_CONFIG = {
  maxNameLength: 200,
  maxDescriptionLength: 2000,
  maxSubjectLength: 200,
  maxBodyPreviewLength: 1000,
  maxUtmLength: 100,
  maxTagsPerCampaign: 20,
  minBudgetCents: 0,
  maxBudgetCents: 1_000_000_000,
  statuses: ['planning', 'scheduled', 'active', 'paused', 'completed', 'cancelled', 'archived'] as CampaignStatus[],
  channels: ['email', 'push', 'sms', 'social', 'in_app', 'web', 'retargeting', 'affiliate', 'influencer'] as CampaignChannel[],
  goals: ['awareness', 'engagement', 'conversion', 'retention', 'reactivation', 'education'] as CampaignGoal[],
  types: ['product_launch', 'seasonal', 'flash_sale', 'loyalty', 'referral', 'win_back', 'brand_awareness', 'abandoned_cart', 'newsletter', 'survey'] as CampaignType[],
  isValidStatus(s: string): s is CampaignStatus {
    return (CAMPAIGN_CONFIG.statuses as string[]).includes(s)
  },
  isValidChannel(c: string): c is CampaignChannel {
    return (CAMPAIGN_CONFIG.channels as string[]).includes(c)
  },
  isValidGoal(g: string): g is CampaignGoal {
    return (CAMPAIGN_CONFIG.goals as string[]).includes(g)
  },
  isValidType(t: string): t is CampaignType {
    return (CAMPAIGN_CONFIG.types as string[]).includes(t)
  },
  isValidEmail(e: string): boolean {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)
  },
  isValidSlug(s: string): boolean {
    return /^[a-z0-9_]+$/.test(s)
  },
}

void {} as Record<string, never>
