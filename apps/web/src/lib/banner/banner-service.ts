import { BANNER_CONFIG } from './banner-config'
import { InvalidStateTransitionError, NotFoundError, ValidationError } from './banner-errors'
import { isInWindow, isValidAudience, isValidColor, isValidPlacement, isValidStatus, isValidType, isValidUrl, nowIso } from './banner-helpers'
import { appendBannerEvent, getBannerById, isBannerInWindow, nextBannerSequence } from './banner-store'
import type { Banner, BannerStatus, BannerStore, CreateBannerInput, UpdateBannerInput } from './banner-types'

const allowedTransitions: Record<BannerStatus, BannerStatus[]> = {
  draft: ['scheduled', 'active', 'archived'],
  scheduled: ['active', 'paused', 'draft', 'archived'],
  active: ['paused', 'expired', 'archived'],
  paused: ['active', 'archived'],
  expired: ['archived', 'draft'],
  archived: ['draft'],
}

export function createBanner(store: BannerStore, input: CreateBannerInput): Banner {
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Name is required', 'name')
  if (input.name.length > BANNER_CONFIG.maxNameLength) throw new ValidationError(`Name too long (max ${BANNER_CONFIG.maxNameLength})`, 'name')
  if (!isValidPlacement(input.placement)) throw new ValidationError(`Invalid placement: ${input.placement}`, 'placement')
  if (!isValidType(input.type)) throw new ValidationError(`Invalid type: ${input.type}`, 'type')
  if (!input.title || input.title.trim().length === 0) throw new ValidationError('Title is required', 'title')
  if (input.title.length > BANNER_CONFIG.maxTitleLength) throw new ValidationError(`Title too long (max ${BANNER_CONFIG.maxTitleLength})`, 'title')
  if (input.subtitle.length > BANNER_CONFIG.maxSubtitleLength) throw new ValidationError(`Subtitle too long (max ${BANNER_CONFIG.maxSubtitleLength})`, 'subtitle')
  if (!input.imageUrl || !isValidUrl(input.imageUrl)) throw new ValidationError('Image URL is required and must be http(s) or /-prefixed', 'imageUrl')
  if (input.imageUrl.length > BANNER_CONFIG.maxImageUrlLength) throw new ValidationError(`Image URL too long`, 'imageUrl')
  if (!input.imageAlt || input.imageAlt.trim().length === 0) throw new ValidationError('Image alt text is required', 'imageAlt')
  if (!input.ctaText || input.ctaText.trim().length === 0) throw new ValidationError('CTA text is required', 'ctaText')
  if (input.ctaText.length > BANNER_CONFIG.maxCtaTextLength) throw new ValidationError(`CTA text too long`, 'ctaText')
  if (!input.ctaUrl || !isValidUrl(input.ctaUrl)) throw new ValidationError('CTA URL is required and must be http(s) or /-prefixed', 'ctaUrl')
  if (input.ctaUrl.length > BANNER_CONFIG.maxCtaUrlLength) throw new ValidationError(`CTA URL too long`, 'ctaUrl')
  if (!input.startsAt) throw new ValidationError('startsAt is required', 'startsAt')
  if (input.endsAt !== undefined && new Date(input.endsAt).getTime() <= new Date(input.startsAt).getTime()) {
    throw new ValidationError('endsAt must be after startsAt', 'endsAt')
  }
  if (input.targetAudience !== undefined && !isValidAudience(input.targetAudience)) {
    throw new ValidationError(`Invalid audience: ${input.targetAudience}`, 'targetAudience')
  }
  const segments = input.segmentCodes ?? []
  if (segments.length > BANNER_CONFIG.maxSegmentsPerBanner) throw new ValidationError(`Too many segments (max ${BANNER_CONFIG.maxSegmentsPerBanner})`, 'segmentCodes')
  const countries = input.countries ?? []
  if (countries.length > BANNER_CONFIG.maxCountriesPerBanner) throw new ValidationError(`Too many countries`, 'countries')
  const primaryColor = input.primaryColor ?? BANNER_CONFIG.defaultPrimaryColor
  const textColor = input.textColor ?? BANNER_CONFIG.defaultTextColor
  if (!isValidColor(primaryColor)) throw new ValidationError('primaryColor must be a hex code', 'primaryColor')
  if (!isValidColor(textColor)) throw new ValidationError('textColor must be a hex code', 'textColor')
  const status: BannerStatus = input.status ?? 'draft'
  if (!isValidStatus(status)) throw new ValidationError(`Invalid status: ${status}`, 'status')

  nextBannerSequence(store)
  const banner: Banner = {
    id: `ban_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    bannerNumber: `BAN-${seq.toString().padStart(6, '0')}`,
    name: input.name.trim(),
    description: input.description,
    placement: input.placement,
    type: input.type,
    status,
    title: input.title.trim(),
    subtitle: input.subtitle,
    imageUrl: input.imageUrl,
    imageAlt: input.imageAlt.trim(),
    ctaText: input.ctaText.trim(),
    ctaUrl: input.ctaUrl,
    priority: input.priority ?? BANNER_CONFIG.defaultPriority,
    startsAt: input.startsAt,
    targetAudience: input.targetAudience ?? 'all_visitors',
    segmentCodes: segments,
    countries,
    viewCount: 0,
    clickCount: 0,
    conversionCount: 0,
    primaryColor,
    textColor,
    createdBy: input.createdBy,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    ...(status === 'active' ? { publishedAt: nowIso() } : {}),
  }
  store.banners.set(banner.id, banner)
  appendBannerEvent(store, 'banner.created', { id: banner.id, placement: banner.placement, status: banner.status })
  return banner
}

export function updateBanner(store: BannerStore, id: string, input: UpdateBannerInput): Banner {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  if (input.name !== undefined && input.name.trim().length === 0) throw new ValidationError('Name cannot be empty', 'name')
  if (input.name !== undefined && input.name.length > BANNER_CONFIG.maxNameLength) throw new ValidationError(`Name too long (max ${BANNER_CONFIG.maxNameLength})`, 'name')
  if (input.placement !== undefined && !isValidPlacement(input.placement)) throw new ValidationError(`Invalid placement: ${input.placement}`, 'placement')
  if (input.type !== undefined && !isValidType(input.type)) throw new ValidationError(`Invalid type: ${input.type}`, 'type')
  if (input.title !== undefined && input.title.trim().length === 0) throw new ValidationError('Title cannot be empty', 'title')
  if (input.title !== undefined && input.title.length > BANNER_CONFIG.maxTitleLength) throw new ValidationError(`Title too long (max ${BANNER_CONFIG.maxTitleLength})`, 'title')
  if (input.subtitle !== undefined && input.subtitle.length > BANNER_CONFIG.maxSubtitleLength) throw new ValidationError(`Subtitle too long`, 'subtitle')
  if (input.imageUrl !== undefined && !isValidUrl(input.imageUrl)) throw new ValidationError('Image URL must be http(s) or /-prefixed', 'imageUrl')
  if (input.imageAlt !== undefined && input.imageAlt.trim().length === 0) throw new ValidationError('Image alt cannot be empty', 'imageAlt')
  if (input.ctaText !== undefined && input.ctaText.trim().length === 0) throw new ValidationError('CTA text cannot be empty', 'ctaText')
  if (input.ctaText !== undefined && input.ctaText.length > BANNER_CONFIG.maxCtaTextLength) throw new ValidationError(`CTA text too long`, 'ctaText')
  if (input.ctaUrl !== undefined && !isValidUrl(input.ctaUrl)) throw new ValidationError('CTA URL must be http(s) or /-prefixed', 'ctaUrl')
  if (input.targetAudience !== undefined && !isValidAudience(input.targetAudience)) throw new ValidationError(`Invalid audience`, 'targetAudience')
  if (input.segmentCodes !== undefined && input.segmentCodes.length > BANNER_CONFIG.maxSegmentsPerBanner) throw new ValidationError(`Too many segments`, 'segmentCodes')
  if (input.primaryColor !== undefined && !isValidColor(input.primaryColor)) throw new ValidationError('primaryColor must be hex', 'primaryColor')
  if (input.textColor !== undefined && !isValidColor(input.textColor)) throw new ValidationError('textColor must be hex', 'textColor')

  const nextStarts = input.startsAt ?? existing.startsAt
  const nextEnds = input.endsAt !== undefined ? input.endsAt : existing.endsAt
  if (nextEnds !== undefined && new Date(nextEnds).getTime() <= new Date(nextStarts).getTime()) {
    throw new ValidationError('endsAt must be after startsAt', 'endsAt')
  }

  const updated: Banner = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name.trim() } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.placement !== undefined ? { placement: input.placement } : {}),
    ...(input.type !== undefined ? { type: input.type } : {}),
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.subtitle !== undefined ? { subtitle: input.subtitle } : {}),
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    ...(input.imageAlt !== undefined ? { imageAlt: input.imageAlt.trim() } : {}),
    ...(input.ctaText !== undefined ? { ctaText: input.ctaText.trim() } : {}),
    ...(input.ctaUrl !== undefined ? { ctaUrl: input.ctaUrl } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    ...(input.targetAudience !== undefined ? { targetAudience: input.targetAudience } : {}),
    ...(input.segmentCodes !== undefined ? { segmentCodes: input.segmentCodes } : {}),
    ...(input.countries !== undefined ? { countries: input.countries } : {}),
    ...(input.primaryColor !== undefined ? { primaryColor: input.primaryColor } : {}),
    ...(input.textColor !== undefined ? { textColor: input.textColor } : {}),
    updatedAt: nowIso(),
  }
  store.banners.set(id, updated)
  appendBannerEvent(store, 'banner.updated', { id, status: updated.status })
  return updated
}

export function deleteBanner(store: BannerStore, id: string): void {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  store.banners.delete(id)
  appendBannerEvent(store, 'banner.deleted', { id, name: existing.name })
}

function transitionStatus(store: BannerStore, id: string, to: BannerStatus): Banner {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  if (!allowedTransitions[existing.status].includes(to)) {
    throw new InvalidStateTransitionError(existing.status, to)
  }
  const updated: Banner = {
    ...existing,
    status: to,
    updatedAt: nowIso(),
    ...(to === 'active' && existing.publishedAt === undefined ? { publishedAt: nowIso() } : {}),
  }
  store.banners.set(id, updated)
  appendBannerEvent(store, 'banner.status_changed', { id, from: existing.status, to })
  return updated
}

export function activateBanner(store: BannerStore, id: string): Banner {
  return transitionStatus(store, id, 'active')
}

export function pauseBanner(store: BannerStore, id: string): Banner {
  return transitionStatus(store, id, 'paused')
}

export function archiveBanner(store: BannerStore, id: string): Banner {
  return transitionStatus(store, id, 'archived')
}

export function scheduleBanner(store: BannerStore, id: string): Banner {
  return transitionStatus(store, id, 'scheduled')
}

export function expireBanner(store: BannerStore, id: string): Banner {
  return transitionStatus(store, id, 'expired')
}

export function trackBannerView(store: BannerStore, id: string): Banner {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  const updated: Banner = { ...existing, viewCount: existing.viewCount + 1, updatedAt: nowIso() }
  store.banners.set(id, updated)
  return updated
}

export function trackBannerClick(store: BannerStore, id: string): Banner {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  const updated: Banner = { ...existing, clickCount: existing.clickCount + 1, updatedAt: nowIso() }
  store.banners.set(id, updated)
  return updated
}

export function trackBannerConversion(store: BannerStore, id: string): Banner {
  const existing = getBannerById(store, id)
  if (!existing) throw new NotFoundError('Banner', id)
  const updated: Banner = { ...existing, conversionCount: existing.conversionCount + 1, updatedAt: nowIso() }
  store.banners.set(id, updated)
  return updated
}

export function autoExpireBanners(store: BannerStore, atIso: string): string[] {
  const expired: string[] = []
  for (const b of store.banners.values()) {
    if (b.status === 'active' && b.endsAt !== undefined && new Date(b.endsAt).getTime() < new Date(atIso).getTime()) {
      transitionStatus(store, b.id, 'expired')
      expired.push(b.id)
    }
  }
  return expired
}

export function getActiveBannersForPlacement(store: BannerStore, placement: string, atIso: string): Banner[] {
  return Array.from(store.banners.values())
    .filter((b) => b.placement === placement && b.status === 'active' && isBannerInWindow(b, atIso))
    .sort((a, b) => a.priority - b.priority)
}

export function getBannersByPlacement(store: BannerStore, placement: string): Banner[] {
  return Array.from(store.banners.values())
    .filter((b) => b.placement === placement)
    .sort((a, b) => a.priority - b.priority)
}

export function getBannerStats(store: BannerStore): { total: number; active: number; scheduled: number; paused: number; expired: number; archived: number; draft: number; totalViews: number; totalClicks: number; totalConversions: number } {
  const all = Array.from(store.banners.values())
  return {
    total: all.length,
    active: all.filter((b) => b.status === 'active').length,
    scheduled: all.filter((b) => b.status === 'scheduled').length,
    paused: all.filter((b) => b.status === 'paused').length,
    expired: all.filter((b) => b.status === 'expired').length,
    archived: all.filter((b) => b.status === 'archived').length,
    draft: all.filter((b) => b.status === 'draft').length,
    totalViews: all.reduce((s, b) => s + b.viewCount, 0),
    totalClicks: all.reduce((s, b) => s + b.clickCount, 0),
    totalConversions: all.reduce((s, b) => s + b.conversionCount, 0),
  }
}

export function getBannersByCountry(store: BannerStore, country: string, atIso: string): Banner[] {
  return Array.from(store.banners.values()).filter((b) => b.status === 'active' && (b.countries.length === 0 || b.countries.includes(country)) && isInWindow(b.startsAt, b.endsAt, atIso))
}

export { isInWindow }
