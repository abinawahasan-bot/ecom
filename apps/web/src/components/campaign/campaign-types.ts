import type { Campaign, CampaignChannel, CampaignGoal, CampaignStatus, CampaignType } from '@/lib/campaign'
import {
  computeConversionRate,
  computeCpa,
  computeCtr,
  computeRoi,
  formatChannel,
  formatCurrency,
  formatDate,
  formatDateTime,
  formatGoal,
  formatStatus,
  formatType,
  isInWindow,
  statusTone,
} from '@/lib/campaign'

export type { Campaign, CampaignChannel, CampaignGoal, CampaignStatus, CampaignType }

export interface CampaignView {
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
  spentPct: number
  remainingCents: number
  startAt: string
  endAt?: string
  scheduledFor?: string
  utmCampaign: string
  utmSource: string
  utmMedium: string
  tags: string[]
  ownerEmail: string
  kpis: {
    impressions: number
    reach: number
    clicks: number
    conversions: number
    revenueCents: number
    unsubscribes: number
    shares: number
  }
  computed: {
    ctr: number
    ctrLabel: string
    conversionRate: number
    conversionRateLabel: string
    cpa: number
    cpaLabel: string
    roi: number
    roiLabel: string
  }
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  statusLabel: string
  channelLabel: string
  goalLabel: string
  typeLabel: string
  isInWindow: boolean
  isOverBudget: boolean
  startAtLabel: string
  endAtLabel: string
  scheduledForLabel: string
  budgetLabel: string
  spentLabel: string
  revenueLabel: string
  createdAt: string
  updatedAt: string
  publishedAt?: string
  completedAt?: string
  archivedAt?: string
}

export function toCampaignView(c: Campaign, atIso: string): CampaignView {
  const ctr = computeCtr(c.kpis.clicks, c.kpis.impressions)
  const conversionRate = computeConversionRate(c.kpis.conversions, c.kpis.clicks)
  const cpa = computeCpa(c.spentCents, c.kpis.conversions)
  const roi = computeRoi(c.kpis.revenueCents, c.spentCents)
  const spentPct = c.budgetCents > 0 ? c.spentCents / c.budgetCents : 0
  return {
    id: c.id,
    campaignNumber: c.campaignNumber,
    name: c.name,
    description: c.description,
    type: c.type,
    status: c.status,
    channel: c.channel,
    goal: c.goal,
    budgetCents: c.budgetCents,
    spentCents: c.spentCents,
    spentPct,
    remainingCents: Math.max(0, c.budgetCents - c.spentCents),
    startAt: c.startAt,
    ...(c.endAt !== undefined ? { endAt: c.endAt } : {}),
    ...(c.scheduledFor !== undefined ? { scheduledFor: c.scheduledFor } : {}),
    utmCampaign: c.utmCampaign,
    utmSource: c.utmSource,
    utmMedium: c.utmMedium,
    tags: c.tags,
    ownerEmail: c.ownerEmail,
    kpis: { ...c.kpis },
    computed: {
      ctr,
      ctrLabel: `${Math.round(ctr * 100)}%`,
      conversionRate,
      conversionRateLabel: `${Math.round(conversionRate * 100)}%`,
      cpa,
      cpaLabel: formatCurrency(cpa),
      roi,
      roiLabel: `${Math.round(roi * 100)}%`,
    },
    tone: statusTone(c.status),
    statusLabel: formatStatus(c.status),
    channelLabel: formatChannel(c.channel),
    goalLabel: formatGoal(c.goal),
    typeLabel: formatType(c.type),
    isInWindow: isInWindow(c.startAt, c.endAt, atIso),
    isOverBudget: c.spentCents > c.budgetCents,
    startAtLabel: formatDateTime(c.startAt),
    endAtLabel: c.endAt !== undefined ? formatDateTime(c.endAt) : '—',
    scheduledForLabel: c.scheduledFor !== undefined ? formatDateTime(c.scheduledFor) : '—',
    budgetLabel: formatCurrency(c.budgetCents),
    spentLabel: formatCurrency(c.spentCents),
    revenueLabel: formatCurrency(c.kpis.revenueCents),
    createdAt: c.createdAt,
    updatedAt: c.updatedAt,
    ...(c.publishedAt !== undefined ? { publishedAt: c.publishedAt } : {}),
    ...(c.completedAt !== undefined ? { completedAt: c.completedAt } : {}),
    ...(c.archivedAt !== undefined ? { archivedAt: c.archivedAt } : {}),
  }
}

export interface CampaignAnalyticsView {
  total: number
  planning: number
  scheduled: number
  active: number
  paused: number
  completed: number
  cancelled: number
  archived: number
  totalBudget: number
  totalSpent: number
  totalRevenue: number
  totalConversions: number
  totalImpressions: number
  totalClicks: number
  ctrLabel: string
  conversionRateLabel: string
  cpaLabel: string
  roiLabel: string
  topByRevenue: CampaignView | null
  topByRoi: CampaignView | null
  topByConversions: CampaignView | null
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  summary: string
  byChannel: { channel: string; label: string; count: number }[]
  byGoal: { goal: string; label: string; count: number }[]
}

export function buildCampaignAnalytics(campaigns: CampaignView[], atIso: string): CampaignAnalyticsView {
  void atIso
  const total = campaigns.length
  const planning = campaigns.filter((c) => c.status === 'planning').length
  const scheduled = campaigns.filter((c) => c.status === 'scheduled').length
  const active = campaigns.filter((c) => c.status === 'active').length
  const paused = campaigns.filter((c) => c.status === 'paused').length
  const completed = campaigns.filter((c) => c.status === 'completed').length
  const cancelled = campaigns.filter((c) => c.status === 'cancelled').length
  const archived = campaigns.filter((c) => c.status === 'archived').length
  const totalBudget = campaigns.reduce((s, c) => s + c.budgetCents, 0)
  const totalSpent = campaigns.reduce((s, c) => s + c.spentCents, 0)
  const totalRevenue = campaigns.reduce((s, c) => s + c.kpis.revenueCents, 0)
  const totalConversions = campaigns.reduce((s, c) => s + c.kpis.conversions, 0)
  const totalImpressions = campaigns.reduce((s, c) => s + c.kpis.impressions, 0)
  const totalClicks = campaigns.reduce((s, c) => s + c.kpis.clicks, 0)
  const ctr = computeCtr(totalClicks, totalImpressions)
  const cr = computeConversionRate(totalConversions, totalClicks)
  const cpa = computeCpa(totalSpent, totalConversions)
  const roi = computeRoi(totalRevenue, totalSpent)
  const ctrLabel = `${Math.round(ctr * 100)}%`
  const conversionRateLabel = `${Math.round(cr * 100)}%`
  const cpaLabel = formatCurrency(cpa)
  const roiLabel = `${Math.round(roi * 100)}%`
  const topByRevenue = campaigns.length === 0 ? null : campaigns.slice().sort((a, b) => b.kpis.revenueCents - a.kpis.revenueCents)[0] ?? null
  const topByRoi = campaigns.length === 0 ? null : campaigns.slice().sort((a, b) => b.computed.roi - a.computed.roi)[0] ?? null
  const topByConversions = campaigns.length === 0 ? null : campaigns.slice().sort((a, b) => b.kpis.conversions - a.kpis.conversions)[0] ?? null
  const tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' = active > 0 ? 'success' : scheduled > 0 ? 'info' : paused > 0 ? 'warning' : 'neutral'
  const summary = `${total} campaigns · ${active} active · ${formatCurrency(totalSpent)} spent · ROI ${roiLabel}`
  const channels: CampaignChannel[] = ['email', 'push', 'sms', 'social', 'in_app', 'web', 'retargeting', 'affiliate', 'influencer']
  const byChannel = channels.map((ch) => ({ channel: ch, label: formatChannel(ch), count: campaigns.filter((c) => c.channel === ch).length }))
  const goals: CampaignGoal[] = ['awareness', 'engagement', 'conversion', 'retention', 'reactivation', 'education']
  const byGoal = goals.map((g) => ({ goal: g, label: formatGoal(g), count: campaigns.filter((c) => c.goal === g).length }))
  return {
    total, planning, scheduled, active, paused, completed, cancelled, archived,
    totalBudget, totalSpent, totalRevenue, totalConversions, totalImpressions, totalClicks,
    ctrLabel, conversionRateLabel, cpaLabel, roiLabel,
    topByRevenue, topByRoi, topByConversions, tone, summary, byChannel, byGoal,
  }
}

export function filterCampaignsByStatus(campaigns: CampaignView[], status: CampaignStatus | 'all'): CampaignView[] {
  if (status === 'all') return campaigns
  return campaigns.filter((c) => c.status === status)
}

export function filterCampaignsByChannel(campaigns: CampaignView[], channel: CampaignChannel | 'all'): CampaignView[] {
  if (channel === 'all') return campaigns
  return campaigns.filter((c) => c.channel === channel)
}

export function filterCampaignsByGoal(campaigns: CampaignView[], goal: CampaignGoal | 'all'): CampaignView[] {
  if (goal === 'all') return campaigns
  return campaigns.filter((c) => c.goal === goal)
}

export function campaignStatusOptions(): { value: CampaignStatus; label: string }[] {
  return [
    { value: 'planning', label: 'Planning' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'completed', label: 'Completed' },
    { value: 'cancelled', label: 'Cancelled' },
    { value: 'archived', label: 'Archived' },
  ]
}

export function campaignChannelOptions(): { value: CampaignChannel; label: string }[] {
  return [
    { value: 'email', label: 'Email' },
    { value: 'push', label: 'Push' },
    { value: 'sms', label: 'SMS' },
    { value: 'social', label: 'Social' },
    { value: 'in_app', label: 'In App' },
    { value: 'web', label: 'Web' },
    { value: 'retargeting', label: 'Retargeting' },
    { value: 'affiliate', label: 'Affiliate' },
    { value: 'influencer', label: 'Influencer' },
  ]
}

export function campaignGoalOptions(): { value: CampaignGoal; label: string }[] {
  return [
    { value: 'awareness', label: 'Awareness' },
    { value: 'engagement', label: 'Engagement' },
    { value: 'conversion', label: 'Conversion' },
    { value: 'retention', label: 'Retention' },
    { value: 'reactivation', label: 'Reactivation' },
    { value: 'education', label: 'Education' },
  ]
}

export function campaignTypeOptions(): { value: CampaignType; label: string }[] {
  return [
    { value: 'product_launch', label: 'Product Launch' },
    { value: 'seasonal', label: 'Seasonal' },
    { value: 'flash_sale', label: 'Flash Sale' },
    { value: 'loyalty', label: 'Loyalty' },
    { value: 'referral', label: 'Referral' },
    { value: 'win_back', label: 'Win Back' },
    { value: 'brand_awareness', label: 'Brand Awareness' },
    { value: 'abandoned_cart', label: 'Abandoned Cart' },
    { value: 'newsletter', label: 'Newsletter' },
    { value: 'survey', label: 'Survey' },
  ]
}

void formatDate
