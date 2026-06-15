export type BannerPlacement =
  | 'homepage_hero'
  | 'homepage_secondary'
  | 'category_top'
  | 'cart_promo'
  | 'checkout_promo'
  | 'product_detail_promo'
  | 'search_top'
  | 'sidebar'
  | 'footer_promo'
  | 'header_announcement'

export type BannerType = 'image' | 'carousel' | 'text' | 'promotional' | 'announcement' | 'seasonal' | 'flash_sale' | 'collection'

export type BannerStatus = 'draft' | 'scheduled' | 'active' | 'paused' | 'expired' | 'archived'

export type BannerAudience = 'all_visitors' | 'new_visitors' | 'returning_visitors' | 'logged_in' | 'logged_out' | 'vip' | 'cart_abandoners' | 'newsletter_subscribers'

export interface Banner {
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
}

export interface BannerAuditEntry {
  id: string
  type: string
  payload: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export interface BannerStore {
  banners: Map<string, Banner>
  sequence: number
  auditLog: BannerAuditEntry[]
}

export interface CreateBannerInput {
  name: string
  description: string
  placement: BannerPlacement
  type: BannerType
  title: string
  subtitle: string
  imageUrl: string
  imageAlt: string
  ctaText: string
  ctaUrl: string
  priority?: number
  startsAt: string
  endsAt?: string
  targetAudience?: BannerAudience
  segmentCodes?: string[]
  countries?: string[]
  primaryColor?: string
  textColor?: string
  createdBy: string
  status?: BannerStatus
}

export interface UpdateBannerInput {
  name?: string
  description?: string
  placement?: BannerPlacement
  type?: BannerType
  title?: string
  subtitle?: string
  imageUrl?: string
  imageAlt?: string
  ctaText?: string
  ctaUrl?: string
  priority?: number
  startsAt?: string
  endsAt?: string
  targetAudience?: BannerAudience
  segmentCodes?: string[]
  countries?: string[]
  primaryColor?: string
  textColor?: string
}
