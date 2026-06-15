import { describe, expect, it } from 'vitest'
import { appendBannerEvent, createBannerStore, getBannerById, isBannerInWindow, listActiveBanners, listAllBanners, listBannersByPlacement, listBannersByStatus, nextBannerSequence } from './banner-store'
import type { Banner } from './banner-types'

function banner(overrides: Partial<Banner> = {}): Banner {
  return {
    id: 'b1',
    bannerNumber: 'BAN-000001',
    name: 'Test',
    description: 'd',
    placement: 'homepage_hero',
    type: 'image',
    status: 'active',
    title: 'T',
    subtitle: 's',
    imageUrl: 'https://x.com/i.jpg',
    imageAlt: 'alt',
    ctaText: 'Buy',
    ctaUrl: 'https://x.com/c',
    priority: 100,
    startsAt: '2025-01-01T00:00:00.000Z',
    targetAudience: 'all_visitors',
    segmentCodes: [],
    countries: [],
    viewCount: 0,
    clickCount: 0,
    conversionCount: 0,
    primaryColor: '#000000',
    textColor: '#ffffff',
    createdBy: 'u1',
    createdAt: '2025-01-01T00:00:00.000Z',
    updatedAt: '2025-01-01T00:00:00.000Z',
    ...overrides,
  }
}

describe('banner-store', () => {
  it('createBannerStore empty', () => {
    const s = createBannerStore()
    expect(s.banners.size).toBe(0)
    expect(s.sequence).toBe(0)
    expect(s.auditLog).toEqual([])
  })

  it('nextBannerSequence increments', () => {
    const s = createBannerStore()
    expect(nextBannerSequence(s)).toBe(1)
    expect(nextBannerSequence(s)).toBe(2)
  })

  it('getBannerById', () => {
    const s = createBannerStore()
    s.banners.set('a', banner({ id: 'a' }))
    expect(getBannerById(s, 'a')?.name).toBe('Test')
    expect(getBannerById(s, 'x')).toBeUndefined()
  })

  it('listAllBanners sorts by priority asc, then createdAt desc', () => {
    const s = createBannerStore()
    s.banners.set('a', banner({ id: 'a', priority: 1, createdAt: '2025-01-01T00:00:00.000Z' }))
    s.banners.set('b', banner({ id: 'b', priority: 2, createdAt: '2025-01-02T00:00:00.000Z' }))
    s.banners.set('c', banner({ id: 'c', priority: 2, createdAt: '2025-01-03T00:00:00.000Z' }))
    expect(listAllBanners(s).map((b) => b.id)).toEqual(['a', 'c', 'b'])
  })

  it('listActiveBanners and listBannersByPlacement', () => {
    const s = createBannerStore()
    s.banners.set('a', banner({ id: 'a', status: 'active', placement: 'homepage_hero' }))
    s.banners.set('b', banner({ id: 'b', status: 'paused', placement: 'homepage_hero' }))
    s.banners.set('c', banner({ id: 'c', status: 'active', placement: 'cart_promo', startsAt: '2099-01-01T00:00:00.000Z' }))
    const at = '2025-06-01T00:00:00.000Z'
    expect(listActiveBanners(s, at).map((b) => b.id)).toEqual(['a'])
    expect(listBannersByPlacement(s, 'homepage_hero', at).map((b) => b.id)).toEqual(['a'])
    expect(listBannersByStatus(s, 'paused').length).toBe(1)
  })

  it('isBannerInWindow', () => {
    const b = banner({ startsAt: '2025-01-01T00:00:00.000Z', endsAt: '2025-12-31T00:00:00.000Z' })
    expect(isBannerInWindow(b, '2025-06-01T00:00:00.000Z')).toBe(true)
    expect(isBannerInWindow(b, '2026-01-01T00:00:00.000Z')).toBe(false)
    const { endsAt: _endsAt, ...bInfinite } = b
    expect(isBannerInWindow(bInfinite, '2025-06-01T00:00:00.000Z')).toBe(true)
    expect(isBannerInWindow(b, '2024-12-31T00:00:00.000Z')).toBe(false)
  })

  it('appendBannerEvent', () => {
    const s = createBannerStore()
    appendBannerEvent(s, 'banner.created', { id: 'x' })
    expect(s.auditLog.length).toBe(1)
    expect(s.auditLog[0]?.type).toBe('banner.created')
  })
})
