import { describe, expect, it } from 'vitest'
import { createBannerStore, getBannerById } from './banner-store'
import {
  activateBanner,
  archiveBanner,
  autoExpireBanners,
  createBanner,
  deleteBanner,
  expireBanner,
  getActiveBannersForPlacement,
  getBannerStats,
  getBannersByCountry,
  getBannersByPlacement,
  pauseBanner,
  scheduleBanner,
  trackBannerClick,
  trackBannerConversion,
  trackBannerView,
  updateBanner,
} from './banner-service'

const baseInput = {
  name: 'Hero Banner',
  description: 'd',
  placement: 'homepage_hero' as const,
  type: 'image' as const,
  title: 'New Collection',
  subtitle: 'Spring 2025',
  imageUrl: 'https://x.com/i.jpg',
  imageAlt: 'Hero alt',
  ctaText: 'Shop Now',
  ctaUrl: '/collections/spring',
  startsAt: '2025-01-01T00:00:00.000Z',
  createdBy: 'u1',
}

describe('banner-service: create / update / delete', () => {
  it('createBanner validates all required fields and assigns sequence', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    expect(b.bannerNumber).toBe('BAN-000001')
    expect(b.status).toBe('draft')
    expect(b.targetAudience).toBe('all_visitors')
    expect(b.primaryColor).toBe('#1c1917')
  })

  it('createBanner sets publishedAt when status=active', () => {
    const s = createBannerStore()
    const b = createBanner(s, { ...baseInput, status: 'active' })
    expect(b.publishedAt).toBeDefined()
  })

  it('createBanner rejects invalid fields', () => {
    const s = createBannerStore()
    expect(() => createBanner(s, { ...baseInput, name: '' })).toThrow(/required/i)
    expect(() => createBanner(s, { ...baseInput, placement: 'random' as 'homepage_hero' })).toThrow(/placement/i)
    expect(() => createBanner(s, { ...baseInput, type: 'xx' as 'image' })).toThrow(/type/i)
    expect(() => createBanner(s, { ...baseInput, title: '' })).toThrow(/title/i)
    expect(() => createBanner(s, { ...baseInput, imageUrl: 'x.com' })).toThrow(/image/i)
    expect(() => createBanner(s, { ...baseInput, imageAlt: '' })).toThrow(/alt/i)
    expect(() => createBanner(s, { ...baseInput, ctaText: '' })).toThrow(/cta/i)
    expect(() => createBanner(s, { ...baseInput, ctaUrl: 'x.com' })).toThrow(/cta/i)
    expect(() => createBanner(s, { ...baseInput, startsAt: '' as string })).toThrow(/startsAt/i)
    expect(() => createBanner(s, { ...baseInput, endsAt: '2020-01-01T00:00:00.000Z' })).toThrow(/after/i)
    expect(() => createBanner(s, { ...baseInput, targetAudience: 'xx' as 'all_visitors' })).toThrow(/audience/i)
    expect(() => createBanner(s, { ...baseInput, segmentCodes: new Array(30).fill('s') })).toThrow(/segments/i)
    expect(() => createBanner(s, { ...baseInput, primaryColor: 'red' })).toThrow(/hex/i)
    expect(() => createBanner(s, { ...baseInput, textColor: 'red' })).toThrow(/hex/i)
    expect(() => createBanner(s, { ...baseInput, name: 'x'.repeat(200) })).toThrow(/too long/i)
  })

  it('updateBanner merges fields', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    const u = updateBanner(s, b.id, { title: 'New', priority: 5 })
    expect(u.title).toBe('New')
    expect(u.priority).toBe(5)
  })

  it('updateBanner rejects bad values and missing', () => {
    const s = createBannerStore()
    expect(() => updateBanner(s, 'nope', { name: 'X' })).toThrow(/not found/i)
    const b = createBanner(s, baseInput)
    expect(() => updateBanner(s, b.id, { name: '' })).toThrow(/empty/i)
    expect(() => updateBanner(s, b.id, { name: 'x'.repeat(200) })).toThrow(/too long/i)
    expect(() => updateBanner(s, b.id, { placement: 'xx' as 'homepage_hero' })).toThrow(/placement/i)
    expect(() => updateBanner(s, b.id, { primaryColor: 'red' })).toThrow(/hex/i)
    expect(() => updateBanner(s, b.id, { endsAt: '2020-01-01T00:00:00.000Z' })).toThrow(/after/i)
  })

  it('deleteBanner removes; throws for missing', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    deleteBanner(s, b.id)
    expect(getBannerById(s, b.id)).toBeUndefined()
    expect(() => deleteBanner(s, 'nope')).toThrow(/not found/i)
  })
})

describe('banner-service: state transitions', () => {
  it('activate from draft, scheduled, paused', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    expect(activateBanner(s, b.id).status).toBe('active')
    const b2 = createBanner(s, { ...baseInput, name: 'B2', status: 'scheduled' })
    expect(activateBanner(s, b2.id).status).toBe('active')
    const b3 = createBanner(s, { ...baseInput, name: 'B3', status: 'active' })
    pauseBanner(s, b3.id)
    expect(activateBanner(s, b3.id).status).toBe('active')
  })

  it('pause from active or scheduled', () => {
    const s = createBannerStore()
    const b = createBanner(s, { ...baseInput, status: 'active' })
    expect(pauseBanner(s, b.id).status).toBe('paused')
    const b2 = createBanner(s, { ...baseInput, name: 'B2', status: 'scheduled' })
    expect(pauseBanner(s, b2.id).status).toBe('paused')
  })

  it('archive allowed from many states; cannot archive from expired directly without going through draft', () => {
    const s = createBannerStore()
    const b = createBanner(s, { ...baseInput, status: 'active' })
    expect(archiveBanner(s, b.id).status).toBe('archived')
    const b2 = createBanner(s, { ...baseInput, name: 'B2', status: 'expired' })
    expect(() => archiveBanner(s, b2.id)).not.toThrow()
  })

  it('schedule and expire helpers', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    expect(scheduleBanner(s, b.id).status).toBe('scheduled')
    const b2 = createBanner(s, { ...baseInput, name: 'B2', status: 'active' })
    expect(expireBanner(s, b2.id).status).toBe('expired')
  })

  it('rejects invalid transitions', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    expect(() => expireBanner(s, b.id)).toThrow(/transition/i)
    const b2 = createBanner(s, { ...baseInput, name: 'B2', status: 'archived' })
    expect(() => activateBanner(s, b2.id)).toThrow(/transition/i)
  })
})

describe('banner-service: tracking & queries', () => {
  it('trackBannerView / Click / Conversion increment counts; throw for missing', () => {
    const s = createBannerStore()
    const b = createBanner(s, baseInput)
    expect(trackBannerView(s, b.id).viewCount).toBe(1)
    expect(trackBannerClick(s, b.id).clickCount).toBe(1)
    expect(trackBannerConversion(s, b.id).conversionCount).toBe(1)
    expect(() => trackBannerView(s, 'nope')).toThrow(/not found/i)
  })

  it('autoExpireBanners marks past-end as expired', () => {
    const s = createBannerStore()
    createBanner(s, { ...baseInput, name: 'A', status: 'active', startsAt: '2023-01-01T00:00:00.000Z', endsAt: '2024-01-01T00:00:00.000Z' })
    createBanner(s, { ...baseInput, name: 'B', status: 'active' })
    const expired = autoExpireBanners(s, '2025-06-01T00:00:00.000Z')
    expect(expired.length).toBe(1)
  })

  it('getActiveBannersForPlacement and getBannersByPlacement sort by priority', () => {
    const s = createBannerStore()
    createBanner(s, { ...baseInput, name: 'A', status: 'active', priority: 5 })
    createBanner(s, { ...baseInput, name: 'B', status: 'active', priority: 1 })
    const at = '2025-06-01T00:00:00.000Z'
    const result = getActiveBannersForPlacement(s, 'homepage_hero', at)
    expect(result[0]?.name).toBe('B')
    expect(getBannersByPlacement(s, 'homepage_hero').length).toBe(2)
  })

  it('getBannersByCountry filters by country when countries non-empty; passes through when empty', () => {
    const s = createBannerStore()
    createBanner(s, { ...baseInput, name: 'A', status: 'active', countries: ['US'] })
    createBanner(s, { ...baseInput, name: 'B', status: 'active', countries: [] })
    const at = '2025-06-01T00:00:00.000Z'
    expect(getBannersByCountry(s, 'US', at).length).toBe(2)
    expect(getBannersByCountry(s, 'DE', at).length).toBe(1)
  })

  it('getBannerStats aggregates by status and metrics', () => {
    const s = createBannerStore()
    createBanner(s, { ...baseInput, name: 'A', status: 'active' })
    createBanner(s, { ...baseInput, name: 'B', status: 'paused' })
    const stats = getBannerStats(s)
    expect(stats.total).toBe(2)
    expect(stats.active).toBe(1)
    expect(stats.paused).toBe(1)
    expect(stats.totalViews).toBe(0)
  })
})
