import type { BannerAudience, BannerPlacement, BannerStatus, BannerType } from './banner-types'

export const BANNER_CONFIG = {
  defaultPriority: 100,
  maxNameLength: 120,
  maxTitleLength: 200,
  maxSubtitleLength: 400,
  maxImageUrlLength: 1000,
  maxCtaTextLength: 80,
  maxCtaUrlLength: 1000,
  maxDescriptionLength: 1000,
  maxSegmentsPerBanner: 20,
  maxCountriesPerBanner: 200,
  defaultPrimaryColor: '#1c1917',
  defaultTextColor: '#ffffff',
  placements: [
    'homepage_hero',
    'homepage_secondary',
    'category_top',
    'cart_promo',
    'checkout_promo',
    'product_detail_promo',
    'search_top',
    'sidebar',
    'footer_promo',
    'header_announcement',
  ] as BannerPlacement[],
  types: ['image', 'carousel', 'text', 'promotional', 'announcement', 'seasonal', 'flash_sale', 'collection'] as BannerType[],
  statuses: ['draft', 'scheduled', 'active', 'paused', 'expired', 'archived'] as BannerStatus[],
  audiences: [
    'all_visitors',
    'new_visitors',
    'returning_visitors',
    'logged_in',
    'logged_out',
    'vip',
    'cart_abandoners',
    'newsletter_subscribers',
  ] as BannerAudience[],
  isValidPlacement(p: string): p is BannerPlacement {
    return (BANNER_CONFIG.placements as string[]).includes(p)
  },
  isValidType(t: string): t is BannerType {
    return (BANNER_CONFIG.types as string[]).includes(t)
  },
  isValidStatus(s: string): s is BannerStatus {
    return (BANNER_CONFIG.statuses as string[]).includes(s)
  },
  isValidAudience(a: string): a is BannerAudience {
    return (BANNER_CONFIG.audiences as string[]).includes(a)
  },
  isValidColor(c: string): boolean {
    return /^#[0-9a-fA-F]{6}$/.test(c)
  },
  isValidUrl(u: string): boolean {
    return /^https?:\/\//.test(u) || u.startsWith('/')
  },
}

void {} as Record<string, never>
