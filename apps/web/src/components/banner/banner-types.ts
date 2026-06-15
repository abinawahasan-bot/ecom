import type { Banner, BannerAudience, BannerPlacement, BannerStatus, BannerType } from '@/lib/banner'
import { formatAudience, formatDateTime, formatPlacement, formatStatus, formatType, statusTone, computeClickThroughRate, computeConversionRate, isInWindow } from '@/lib/banner'

export type { Banner, BannerAudience, BannerPlacement, BannerStatus, BannerType }

export interface BannerView {
  id: string
  bannerNumber: string
  name: string
  description: string
  placement: BannerPlacement
  type: BannerType
  status: BannerStatus
  title: string
  subtitle: string
  imageUrl: string
  imageAlt: string
  ctaText: string
  ctaUrl: string
  priority: number
  startsAt: string
  endsAt?: string
  targetAudience: BannerAudience
  segmentCodes: string[]
  countries: string[]
  viewCount: number
  clickCount: number
  conversionCount: number
  primaryColor: string
  textColor: string
  createdBy: string
  createdAt: string
  updatedAt: string
  publishedAt?: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  statusLabel: string
  placementLabel: string
  typeLabel: string
  audienceLabel: string
  ctrLabel: string
  cvrLabel: string
  isInWindow: boolean
  startsAtLabel: string
  endsAtLabel: string
}

export function toBannerView(b: Banner, atIso: string): BannerView {
  return {
    id: b.id,
    bannerNumber: b.bannerNumber,
    name: b.name,
    description: b.description,
    placement: b.placement,
    type: b.type,
    status: b.status,
    title: b.title,
    subtitle: b.subtitle,
    imageUrl: b.imageUrl,
    imageAlt: b.imageAlt,
    ctaText: b.ctaText,
    ctaUrl: b.ctaUrl,
    priority: b.priority,
    startsAt: b.startsAt,
    ...(b.endsAt !== undefined ? { endsAt: b.endsAt } : {}),
    targetAudience: b.targetAudience,
    segmentCodes: b.segmentCodes,
    countries: b.countries,
    viewCount: b.viewCount,
    clickCount: b.clickCount,
    conversionCount: b.conversionCount,
    primaryColor: b.primaryColor,
    textColor: b.textColor,
    createdBy: b.createdBy,
    createdAt: b.createdAt,
    updatedAt: b.updatedAt,
    ...(b.publishedAt !== undefined ? { publishedAt: b.publishedAt } : {}),
    tone: statusTone(b.status),
    statusLabel: formatStatus(b.status),
    placementLabel: formatPlacement(b.placement),
    typeLabel: formatType(b.type),
    audienceLabel: formatAudience(b.targetAudience),
    ctrLabel: `${Math.round(computeClickThroughRate(b.clickCount, b.viewCount) * 100)}%`,
    cvrLabel: `${Math.round(computeConversionRate(b.conversionCount, b.viewCount) * 100)}%`,
    isInWindow: isInWindow(b.startsAt, b.endsAt, atIso),
    startsAtLabel: formatDateTime(b.startsAt),
    endsAtLabel: b.endsAt !== undefined ? formatDateTime(b.endsAt) : '—',
  }
}

export interface BannerAnalyticsView {
  total: number
  active: number
  scheduled: number
  paused: number
  expired: number
  archived: number
  draft: number
  totalViews: number
  totalClicks: number
  totalConversions: number
  ctrLabel: string
  cvrLabel: string
  topByViews: BannerView | null
  topByCtr: BannerView | null
  tone: 'success' | 'info' | 'warning' | 'neutral'
  summary: string
  byPlacement: { placement: string; label: string; count: number }[]
}

export function buildBannerAnalytics(banners: BannerView[], atIso: string): BannerAnalyticsView {
  const total = banners.length
  const active = banners.filter((b) => b.status === 'active' && b.isInWindow).length
  const scheduled = banners.filter((b) => b.status === 'scheduled').length
  const paused = banners.filter((b) => b.status === 'paused').length
  const expired = banners.filter((b) => b.status === 'expired').length
  const archived = banners.filter((b) => b.status === 'archived').length
  const draft = banners.filter((b) => b.status === 'draft').length
  const totalViews = banners.reduce((s, b) => s + b.viewCount, 0)
  const totalClicks = banners.reduce((s, b) => s + b.clickCount, 0)
  const totalConversions = banners.reduce((s, b) => s + b.conversionCount, 0)
  const ctrLabel = `${Math.round(computeClickThroughRate(totalClicks, totalViews) * 100)}%`
  const cvrLabel = `${Math.round(computeConversionRate(totalConversions, totalViews) * 100)}%`
  const topByViews = banners.length === 0 ? null : banners.slice().sort((a, b) => b.viewCount - a.viewCount)[0] ?? null
  const topByCtr = banners.length === 0 ? null : banners.slice().sort((a, b) => computeClickThroughRate(b.clickCount, b.viewCount) - computeClickThroughRate(a.clickCount, a.viewCount))[0] ?? null
  const tone: 'success' | 'info' | 'warning' | 'neutral' = active > 0 ? 'success' : paused > 0 ? 'warning' : 'neutral'
  const summary = `${total} banners · ${active} live · ${totalViews.toLocaleString('en-US')} views · CTR ${ctrLabel}`
  const placements = ['homepage_hero', 'homepage_secondary', 'category_top', 'cart_promo', 'checkout_promo', 'product_detail_promo', 'search_top', 'sidebar', 'footer_promo', 'header_announcement']
  const byPlacement = placements.map((p) => {
    const label = formatPlacement(p as BannerPlacement)
    const count = banners.filter((b) => b.placement === p).length
    return { placement: p, label, count }
  })
  void atIso
  return { total, active, scheduled, paused, expired, archived, draft, totalViews, totalClicks, totalConversions, ctrLabel, cvrLabel, topByViews, topByCtr, tone, summary, byPlacement }
}

export function filterBannersByStatus(banners: BannerView[], status: BannerStatus | 'all'): BannerView[] {
  if (status === 'all') return banners
  return banners.filter((b) => b.status === status)
}

export function filterBannersByPlacement(banners: BannerView[], placement: BannerPlacement | 'all'): BannerView[] {
  if (placement === 'all') return banners
  return banners.filter((b) => b.placement === placement)
}

export function bannerPlacementOptions(): { value: BannerPlacement; label: string }[] {
  return [
    { value: 'homepage_hero', label: 'Homepage Hero' },
    { value: 'homepage_secondary', label: 'Homepage Secondary' },
    { value: 'category_top', label: 'Category Top' },
    { value: 'cart_promo', label: 'Cart Promo' },
    { value: 'checkout_promo', label: 'Checkout Promo' },
    { value: 'product_detail_promo', label: 'Product Detail Promo' },
    { value: 'search_top', label: 'Search Top' },
    { value: 'sidebar', label: 'Sidebar' },
    { value: 'footer_promo', label: 'Footer Promo' },
    { value: 'header_announcement', label: 'Header Announcement' },
  ]
}

export function bannerStatusOptions(): { value: BannerStatus; label: string }[] {
  return [
    { value: 'draft', label: 'Draft' },
    { value: 'scheduled', label: 'Scheduled' },
    { value: 'active', label: 'Active' },
    { value: 'paused', label: 'Paused' },
    { value: 'expired', label: 'Expired' },
    { value: 'archived', label: 'Archived' },
  ]
}

export function bannerTypeOptions(): { value: BannerType; label: string }[] {
  return [
    { value: 'image', label: 'Image' },
    { value: 'carousel', label: 'Carousel' },
    { value: 'text', label: 'Text' },
    { value: 'promotional', label: 'Promotional' },
    { value: 'announcement', label: 'Announcement' },
    { value: 'seasonal', label: 'Seasonal' },
    { value: 'flash_sale', label: 'Flash Sale' },
    { value: 'collection', label: 'Collection' },
  ]
}
