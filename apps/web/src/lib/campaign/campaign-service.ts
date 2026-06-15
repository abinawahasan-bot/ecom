import { CAMPAIGN_CONFIG } from './campaign-config'
import { InvalidStateTransitionError, NotFoundError, ValidationError } from './campaign-errors'
import {
  isValidChannel,
  isValidEmail,
  isValidGoal,
  isValidSlug,
  isValidStatus,
  isValidType,
  nowIso,
} from './campaign-helpers'
import {
  appendCampaignEvent,
  getCampaignById,
  nextCampaignSequence,
} from './campaign-store'
import type { Campaign, CampaignKpis, CampaignStatus, CampaignStore, CreateCampaignInput, UpdateCampaignInput } from './campaign-types'

const emptyKpis: CampaignKpis = { impressions: 0, reach: 0, clicks: 0, conversions: 0, revenueCents: 0, unsubscribes: 0, shares: 0 }

const allowedTransitions: Record<CampaignStatus, CampaignStatus[]> = {
  planning: ['scheduled', 'active', 'cancelled', 'archived'],
  scheduled: ['active', 'paused', 'cancelled', 'archived'],
  active: ['paused', 'completed', 'cancelled'],
  paused: ['active', 'completed', 'cancelled'],
  completed: ['archived'],
  cancelled: ['archived'],
  archived: ['planning'],
}

export function createCampaign(store: CampaignStore, input: CreateCampaignInput): Campaign {
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Name is required', 'name')
  if (input.name.length > CAMPAIGN_CONFIG.maxNameLength) throw new ValidationError(`Name too long (max ${CAMPAIGN_CONFIG.maxNameLength})`, 'name')
  if (!input.description) throw new ValidationError('Description is required', 'description')
  if (input.description.length > CAMPAIGN_CONFIG.maxDescriptionLength) throw new ValidationError(`Description too long (max ${CAMPAIGN_CONFIG.maxDescriptionLength})`, 'description')
  if (!isValidType(input.type)) throw new ValidationError(`Invalid type: ${input.type}`, 'type')
  if (!isValidChannel(input.channel)) throw new ValidationError(`Invalid channel: ${input.channel}`, 'channel')
  if (!isValidGoal(input.goal)) throw new ValidationError(`Invalid goal: ${input.goal}`, 'goal')
  if (input.budgetCents < CAMPAIGN_CONFIG.minBudgetCents || input.budgetCents > CAMPAIGN_CONFIG.maxBudgetCents) {
    throw new ValidationError(`budgetCents must be between ${CAMPAIGN_CONFIG.minBudgetCents} and ${CAMPAIGN_CONFIG.maxBudgetCents}`, 'budgetCents')
  }
  if (!input.startAt) throw new ValidationError('startAt is required', 'startAt')
  if (input.endAt !== undefined && new Date(input.endAt).getTime() <= new Date(input.startAt).getTime()) {
    throw new ValidationError('endAt must be after startAt', 'endAt')
  }
  if (input.scheduledFor !== undefined && new Date(input.scheduledFor).getTime() <= Date.now()) {
    throw new ValidationError('scheduledFor must be in the future', 'scheduledFor')
  }
  if (!isValidEmail(input.ownerEmail)) throw new ValidationError('Invalid owner email', 'ownerEmail')
  if (!isValidSlug(input.utmCampaign)) throw new ValidationError('utmCampaign must be lowercase alphanumeric / underscore', 'utmCampaign')
  if (!isValidSlug(input.utmSource)) throw new ValidationError('utmSource must be lowercase alphanumeric / underscore', 'utmSource')
  if (!isValidSlug(input.utmMedium)) throw new ValidationError('utmMedium must be lowercase alphanumeric / underscore', 'utmMedium')
  if (input.utmCampaign.length > CAMPAIGN_CONFIG.maxUtmLength) throw new ValidationError('utmCampaign too long', 'utmCampaign')
  if (input.utmSource.length > CAMPAIGN_CONFIG.maxUtmLength) throw new ValidationError('utmSource too long', 'utmSource')
  if (input.utmMedium.length > CAMPAIGN_CONFIG.maxUtmLength) throw new ValidationError('utmMedium too long', 'utmMedium')
  if (input.subject !== undefined && input.subject.length > CAMPAIGN_CONFIG.maxSubjectLength) throw new ValidationError('Subject too long', 'subject')
  if (input.bodyPreview !== undefined && input.bodyPreview.length > CAMPAIGN_CONFIG.maxBodyPreviewLength) throw new ValidationError('Body preview too long', 'bodyPreview')
  const tags = input.tags ?? []
  if (tags.length > CAMPAIGN_CONFIG.maxTagsPerCampaign) throw new ValidationError(`Too many tags`, 'tags')
  const status: CampaignStatus = input.status ?? 'planning'
  if (!isValidStatus(status)) throw new ValidationError(`Invalid status: ${status}`, 'status')

  nextCampaignSequence(store)
  const c: Campaign = {
    id: `cmp_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    campaignNumber: `CMP-${seq.toString().padStart(6, '0')}`,
    name: input.name.trim(),
    description: input.description,
    type: input.type,
    status,
    channel: input.channel,
    goal: input.goal,
    budgetCents: input.budgetCents,
    spentCents: 0,
    startAt: input.startAt,
    subject: input.subject,
    bodyPreview: input.bodyPreview,
    utmCampaign: input.utmCampaign,
    utmSource: input.utmSource,
    utmMedium: input.utmMedium,
    tags,
    ownerEmail: input.ownerEmail,
    kpis: { ...emptyKpis },
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
    ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
    ...(input.audienceSegmentId !== undefined ? { audienceSegmentId: input.audienceSegmentId } : {}),
    ...(input.assignedBannerId !== undefined ? { assignedBannerId: input.assignedBannerId } : {}),
    ...(input.assignedBlogPostId !== undefined ? { assignedBlogPostId: input.assignedBlogPostId } : {}),
    ...(input.assignedPageId !== undefined ? { assignedPageId: input.assignedPageId } : {}),
    ...(status === 'active' ? { publishedAt: nowIso() } : {}),
  }
  store.campaigns.set(c.id, c)
  appendCampaignEvent(store, 'campaign.created', { id: c.id, status: c.status, channel: c.channel })
  return c
}

export function updateCampaign(store: CampaignStore, id: string, input: UpdateCampaignInput): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (input.name !== undefined && input.name.trim().length === 0) throw new ValidationError('Name cannot be empty', 'name')
  if (input.name !== undefined && input.name.length > CAMPAIGN_CONFIG.maxNameLength) throw new ValidationError(`Name too long`, 'name')
  if (input.description !== undefined && input.description.length > CAMPAIGN_CONFIG.maxDescriptionLength) throw new ValidationError('Description too long', 'description')
  if (input.type !== undefined && !isValidType(input.type)) throw new ValidationError(`Invalid type`, 'type')
  if (input.channel !== undefined && !isValidChannel(input.channel)) throw new ValidationError(`Invalid channel`, 'channel')
  if (input.goal !== undefined && !isValidGoal(input.goal)) throw new ValidationError(`Invalid goal`, 'goal')
  if (input.budgetCents !== undefined && (input.budgetCents < 0 || input.budgetCents > CAMPAIGN_CONFIG.maxBudgetCents)) throw new ValidationError('budgetCents out of range', 'budgetCents')
  if (input.ownerEmail !== undefined && !isValidEmail(input.ownerEmail)) throw new ValidationError('Invalid email', 'ownerEmail')
  if (input.utmCampaign !== undefined && !isValidSlug(input.utmCampaign)) throw new ValidationError('utmCampaign invalid', 'utmCampaign')
  if (input.utmSource !== undefined && !isValidSlug(input.utmSource)) throw new ValidationError('utmSource invalid', 'utmSource')
  if (input.utmMedium !== undefined && !isValidSlug(input.utmMedium)) throw new ValidationError('utmMedium invalid', 'utmMedium')

  const nextStart = input.startAt ?? existing.startAt
  const nextEnd = input.endAt !== undefined ? input.endAt : existing.endAt
  if (nextEnd !== undefined && new Date(nextEnd).getTime() <= new Date(nextStart).getTime()) {
    throw new ValidationError('endAt must be after startAt', 'endAt')
  }
  if (input.tags !== undefined && input.tags.length > CAMPAIGN_CONFIG.maxTagsPerCampaign) throw new ValidationError('Too many tags', 'tags')

  const updated: Campaign = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.channel !== undefined ? { channel: input.channel } : {}),
    ...(input.goal !== undefined ? { goal: input.goal } : {}),
    ...(input.budgetCents !== undefined ? { budgetCents: input.budgetCents } : {}),
    ...(input.startAt !== undefined ? { startAt: input.startAt } : {}),
    ...(input.endAt !== undefined ? { endAt: input.endAt } : {}),
    ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
    ...(input.audienceSegmentId !== undefined ? { audienceSegmentId: input.audienceSegmentId } : {}),
    ...(input.assignedBannerId !== undefined ? { assignedBannerId: input.assignedBannerId } : {}),
    ...(input.assignedBlogPostId !== undefined ? { assignedBlogPostId: input.assignedBlogPostId } : {}),
    ...(input.assignedPageId !== undefined ? { assignedPageId: input.assignedPageId } : {}),
    ...(input.subject !== undefined ? { subject: input.subject } : {}),
    ...(input.bodyPreview !== undefined ? { bodyPreview: input.bodyPreview } : {}),
    ...(input.utmCampaign !== undefined ? { utmCampaign: input.utmCampaign } : {}),
    ...(input.utmSource !== undefined ? { utmSource: input.utmSource } : {}),
    ...(input.utmMedium !== undefined ? { utmMedium: input.utmMedium } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.ownerEmail !== undefined ? { ownerEmail: input.ownerEmail } : {}),
    updatedAt: nowIso(),
  }
  store.campaigns.set(id, updated)
  appendCampaignEvent(store, 'campaign.updated', { id, status: updated.status })
  return updated
}

export function deleteCampaign(store: CampaignStore, id: string): void {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  store.campaigns.delete(id)
  appendCampaignEvent(store, 'campaign.deleted', { id, name: existing.name })
}

function transitionStatus(store: CampaignStore, id: string, to: CampaignStatus): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (!allowedTransitions[existing.status].includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const updated: Campaign = {
    ...existing,
    status: to,
    updatedAt: nowIso(),
    ...(to === 'active' && existing.publishedAt === undefined ? { publishedAt: nowIso() } : {}),
    ...(to === 'completed' ? { completedAt: nowIso() } : {}),
    ...(to === 'archived' ? { archivedAt: nowIso() } : {}),
  }
  store.campaigns.set(id, updated)
  appendCampaignEvent(store, 'campaign.status_changed', { id, from: existing.status, to })
  return updated
}

export function activateCampaign(store: CampaignStore, id: string): Campaign { return transitionStatus(store, id, 'active') }
export function pauseCampaign(store: CampaignStore, id: string): Campaign { return transitionStatus(store, id, 'paused') }
export function completeCampaign(store: CampaignStore, id: string): Campaign { return transitionStatus(store, id, 'completed') }
export function cancelCampaign(store: CampaignStore, id: string): Campaign { return transitionStatus(store, id, 'cancelled') }
export function archiveCampaign(store: CampaignStore, id: string): Campaign { return transitionStatus(store, id, 'archived') }
export function scheduleCampaign(store: CampaignStore, id: string, scheduledFor: string): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (new Date(scheduledFor).getTime() <= Date.now()) throw new ValidationError('scheduledFor must be in the future', 'scheduledFor')
  const updated = updateCampaign(store, id, { scheduledFor })
  return transitionStatus(store, id, 'scheduled')
}

export function trackCampaignImpressions(store: CampaignStore, id: string, n: number = 1): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (n <= 0) throw new ValidationError('n must be positive', 'n')
  const updated: Campaign = { ...existing, kpis: { ...existing.kpis, impressions: existing.kpis.impressions + n, reach: existing.kpis.reach + n }, updatedAt: nowIso() }
  store.campaigns.set(id, updated)
  return updated
}

export function trackCampaignClick(store: CampaignStore, id: string): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  const updated: Campaign = { ...existing, kpis: { ...existing.kpis, clicks: existing.kpis.clicks + 1 }, updatedAt: nowIso() }
  store.campaigns.set(id, updated)
  return updated
}

export function trackCampaignConversion(store: CampaignStore, id: string, revenueCents: number = 0): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (revenueCents < 0) throw new ValidationError('revenueCents cannot be negative', 'revenueCents')
  const updated: Campaign = { ...existing, kpis: { ...existing.kpis, conversions: existing.kpis.conversions + 1, revenueCents: existing.kpis.revenueCents + revenueCents }, updatedAt: nowIso() }
  store.campaigns.set(id, updated)
  return updated
}

export function trackCampaignSpend(store: CampaignStore, id: string, cents: number): Campaign {
  const existing = getCampaignById(store, id)
  if (!existing) throw new NotFoundError('Campaign', id)
  if (cents <= 0) throw new ValidationError('cents must be positive', 'cents')
  if (existing.spentCents + cents > existing.budgetCents) throw new ValidationError('Spend would exceed budget', 'cents')
  const updated: Campaign = { ...existing, spentCents: existing.spentCents + cents, updatedAt: nowIso() }
  store.campaigns.set(id, updated)
  return updated
}

export function autoCompleteCampaigns(store: CampaignStore, atIso: string): string[] {
  const completed: string[] = []
  for (const c of store.campaigns.values()) {
    if (c.status === 'active' && c.endAt !== undefined && new Date(c.endAt).getTime() < new Date(atIso).getTime()) {
      transitionStatus(store, c.id, 'completed')
      completed.push(c.id)
    }
  }
  return completed
}

export function getCampaignStats(store: CampaignStore): {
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
} {
  const all = Array.from(store.campaigns.values())
  return {
    total: all.length,
    planning: all.filter((c) => c.status === 'planning').length,
    scheduled: all.filter((c) => c.status === 'scheduled').length,
    active: all.filter((c) => c.status === 'active').length,
    paused: all.filter((c) => c.status === 'paused').length,
    completed: all.filter((c) => c.status === 'completed').length,
    cancelled: all.filter((c) => c.status === 'cancelled').length,
    archived: all.filter((c) => c.status === 'archived').length,
    totalBudget: all.reduce((s, c) => s + c.budgetCents, 0),
    totalSpent: all.reduce((s, c) => s + c.spentCents, 0),
    totalRevenue: all.reduce((s, c) => s + c.kpis.revenueCents, 0),
    totalConversions: all.reduce((s, c) => s + c.kpis.conversions, 0),
  }
}
