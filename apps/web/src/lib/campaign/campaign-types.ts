export type CampaignStatus = 'planning' | 'scheduled' | 'active' | 'paused' | 'completed' | 'cancelled' | 'archived'
export type CampaignChannel = 'email' | 'push' | 'sms' | 'social' | 'in_app' | 'web' | 'retargeting' | 'affiliate' | 'influencer'
export type CampaignGoal = 'awareness' | 'engagement' | 'conversion' | 'retention' | 'reactivation' | 'education'
export type CampaignType = 'product_launch' | 'seasonal' | 'flash_sale' | 'loyalty' | 'referral' | 'win_back' | 'brand_awareness' | 'abandoned_cart' | 'newsletter' | 'survey'

export interface CampaignKpis {
  impressions: number
  reach: number
  clicks: number
  conversions: number
  revenueCents: number
  unsubscribes: number
  shares: number
}

export interface Campaign {
  id: string
  campaignNumber: string
  name: string
  description: string
  type: CampaignType
  status: CampaignStatus
  channel: CampaignChannel
  goal: CampaignGoal
  budgetCents: number
  spentCents: number
  startAt: string
  endAt?: string
  scheduledFor?: string
  audienceSegmentId?: string
  assignedBannerId?: string
  assignedBlogPostId?: string
  assignedPageId?: string
  subject?: string
  bodyPreview?: string
  utmCampaign: string
  utmSource: string
  utmMedium: string
  tags: string[]
  ownerEmail: string
  kpis: CampaignKpis
  createdAt: string
  updatedAt: string
  publishedAt?: string
  completedAt?: string
  archivedAt?: string
}

export interface CampaignAuditEntry {
  id: string
  type: string
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export interface CampaignStore {
  campaigns: Map<string, Campaign>
  sequence: number
  auditLog: CampaignAuditEntry[]
}

export interface CreateCampaignInput {
  name: string
  description: string
  type: CampaignType
  channel: CampaignChannel
  goal: CampaignGoal
  budgetCents: number
  startAt: string
  endAt?: string
  scheduledFor?: string
  audienceSegmentId?: string
  assignedBannerId?: string
  assignedBlogPostId?: string
  assignedPageId?: string
  subject?: string
  bodyPreview?: string
  utmCampaign: string
  utmSource: string
  utmMedium: string
  tags?: string[]
  ownerEmail: string
  status?: CampaignStatus
}

export interface UpdateCampaignInput {
  name?: string
  description?: string
  type?: CampaignType
  channel?: CampaignChannel
  goal?: CampaignGoal
  budgetCents?: number
  startAt?: string
  endAt?: string
  scheduledFor?: string
  audienceSegmentId?: string
  assignedBannerId?: string
  assignedBlogPostId?: string
  assignedPageId?: string
  subject?: string
  bodyPreview?: string
  utmCampaign?: string
  utmSource?: string
  utmMedium?: string
  tags?: string[]
  ownerEmail?: string
}
