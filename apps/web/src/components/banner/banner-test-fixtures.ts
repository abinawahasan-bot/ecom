import type { Banner, BannerPlacement, BannerStatus, BannerType } from '@/lib/banner'

export function buildBanner(overrides: Partial<Banner> = {}): Banner {
  return {
    id: 'ban_test_1',
    bannerNumber: 'BAN-000001',
    name: 'Test Banner',
    description: 'A test banner',
    placement: 'homepage_hero',
    type: 'image',
    status: 'draft',
    title: 'Test Title',
    subtitle: 'Test subtitle',
    imageUrl: 'https://x.com/i.jpg',
    imageAlt: 'Test alt',
    ctaText: 'Shop',
    ctaUrl: '/collections/test',
    priority: 100,
    startsAt: '2025-01-01T00:00:00.000Z',
    targetAudience: 'all_visitors',
    segmentCodes: [],
    countries: [],
    viewCount: 0,
    clickCount: 0,
    conversionCount: 0,
    primaryColor: '#1c1917',
    textColor: '#ffffff',
    createdBy: 'u1',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

export function buildBannerSeed(): Banner[] {
  return [
    buildBanner({ id: 'b1', bannerNumber: 'BAN-000001', name: 'Spring Hero', status: 'active', placement: 'homepage_hero', priority: 1, viewCount: 12000, clickCount: 360, conversionCount: 24, publishedAt: '2025-02-01T00:00:00.000Z' }),
    buildBanner({ id: 'b2', bannerNumber: 'BAN-000002', name: 'Cart Promo', status: 'active', placement: 'cart_promo', priority: 5, viewCount: 8000, clickCount: 400, conversionCount: 80 }),
    buildBanner({ id: 'b3', bannerNumber: 'BAN-000003', name: 'Flash Sale Teaser', status: 'scheduled', placement: 'homepage_secondary', priority: 2, viewCount: 0 }),
    buildBanner({ id: 'b4', bannerNumber: 'BAN-000004', name: 'Free Shipping', status: 'paused', placement: 'header_announcement', priority: 10, viewCount: 5000, clickCount: 100 }),
    buildBanner({ id: 'b5', bannerNumber: 'BAN-000005', name: 'Archived Summer', status: 'archived', placement: 'homepage_hero', priority: 99, viewCount: 30000, clickCount: 900, conversionCount: 60, publishedAt: '2024-07-01T00:00:00.000Z' }),
    buildBanner({ id: 'b6', bannerNumber: 'BAN-000006', name: 'New Arrivals', status: 'active', placement: 'category_top', priority: 3, viewCount: 4500, clickCount: 180, conversionCount: 30 }),
  ]
}

export function buildBanners(n: number): Banner[] {
  const placements: BannerPlacement[] = ['homepage_hero', 'homepage_secondary', 'category_top', 'cart_promo', 'checkout_promo', 'product_detail_promo', 'search_top', 'sidebar', 'footer_promo', 'header_announcement']
  const types: BannerType[] = ['image', 'carousel', 'text', 'promotional', 'announcement', 'seasonal', 'flash_sale', 'collection']
  const statuses: BannerStatus[] = ['draft', 'scheduled', 'active', 'paused', 'expired', 'archived']
  return Array.from({ length: n }).map((_, i) => buildBanner({
    id: `ban_${i}`,
    bannerNumber: `BAN-${(i + 1).toString().padStart(6, '0')}`,
    name: `Banner ${i}`,
    placement: placements[i % placements.length] ?? 'homepage_hero',
    type: types[i % types.length] ?? 'image',
    status: statuses[i % statuses.length] ?? 'draft',
  }))
}
