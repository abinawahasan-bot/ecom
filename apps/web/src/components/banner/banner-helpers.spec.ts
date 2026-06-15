import { describe, expect, it } from 'vitest'
import { toBannerView, buildBannerAnalytics, filterBannersByStatus, filterBannersByPlacement, bannerPlacementOptions, bannerStatusOptions, bannerTypeOptions } from './banner-types'
import { buildBannerSeed, buildBanners } from './banner-test-fixtures'

const AT = '2025-06-01T00:00:00.000Z'

describe('banner-types and helpers', () => {
  it('options expose canonical values', () => {
    expect(bannerPlacementOptions().length).toBe(10)
    expect(bannerStatusOptions().map((s) => s.value)).toEqual(['draft', 'scheduled', 'active', 'paused', 'expired', 'archived'])
    expect(bannerTypeOptions().length).toBe(8)
  })

  it('toBannerView maps tone, labels, CTR, CVR, in-window', () => {
    const seed = buildBannerSeed()
    const v = toBannerView(seed[0]!, AT)
    expect(v.tone).toBe('success')
    expect(v.statusLabel).toBe('Active')
    expect(v.placementLabel).toBe('Homepage Hero')
    expect(v.audienceLabel).toBe('All Visitors')
    expect(v.ctrLabel).toMatch(/%/)
    expect(v.cvrLabel).toMatch(/%/)
    expect(v.isInWindow).toBe(true)
  })

  it('toBannerView reports out-of-window when applicable', () => {
    const seed = buildBannerSeed()
    const expired = { ...seed[0]!, status: 'active' as const, endsAt: '2024-01-01T00:00:00.000Z' }
    const v = toBannerView(expired, AT)
    expect(v.isInWindow).toBe(false)
  })

  it('buildBannerAnalytics aggregates counts, top performers, by placement', () => {
    const seed = buildBannerSeed()
    const views = seed.map((b) => toBannerView(b, AT))
    const a = buildBannerAnalytics(views, AT)
    expect(a.total).toBe(seed.length)
    expect(a.byPlacement.length).toBe(10)
    expect(a.topByViews).not.toBeNull()
    expect(a.summary).toContain('banners')
  })

  it('filters: byStatus / byPlacement', () => {
    const views = buildBanners(6).map((b) => toBannerView(b, AT))
    expect(filterBannersByStatus(views, 'all').length).toBe(6)
    expect(filterBannersByStatus(views, 'active').length).toBeGreaterThan(0)
    expect(filterBannersByPlacement(views, 'all').length).toBe(6)
    expect(filterBannersByPlacement(views, 'homepage_hero').length).toBeGreaterThan(0)
  })
})
