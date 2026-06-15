import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { _resetForTests, useBannerStore } from './banner-store'
import { bannerSampleBanners } from './banner-sample-data'

describe('useBannerStore', () => {
  beforeEach(() => { _resetForTests(); useBannerStore.getState().reset() })
  afterEach(() => { useBannerStore.getState().reset() })

  it('starts empty', () => {
    const s = useBannerStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.banners).toEqual([])
  })

  it('hydrate populates view', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    const s = useBannerStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.banners.length).toBe(bannerSampleBanners.length)
  })

  it('tab, status, placement, search, select', () => {
    const fn = useBannerStore.getState()
    fn.setActiveTab('preview')
    expect(useBannerStore.getState().activeTab).toBe('preview')
    fn.setStatusFilter('active')
    expect(useBannerStore.getState().statusFilter).toBe('active')
    fn.setPlacementFilter('homepage_hero')
    expect(useBannerStore.getState().placementFilter).toBe('homepage_hero')
    fn.setSearchTerm('q')
    expect(useBannerStore.getState().searchTerm).toBe('q')
    fn.selectBanner('x')
    expect(useBannerStore.getState().selectedBannerId).toBe('x')
  })

  it('trackView/Click/Conversion increment and update view', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    const b = useBannerStore.getState().view.banners[0]
    expect(b).toBeDefined()
    if (!b) return
    useBannerStore.getState().trackView(b.id)
    useBannerStore.getState().trackClick(b.id)
    useBannerStore.getState().trackConversion(b.id)
    const updated = useBannerStore.getState().view.banners.find((x) => x.id === b.id)
    expect(updated?.viewCount).toBe(b.viewCount + 1)
    expect(updated?.clickCount).toBe(b.clickCount + 1)
    expect(updated?.conversionCount).toBe(b.conversionCount + 1)
  })

  it('track on missing is a no-op', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    useBannerStore.getState().trackView('nope')
    useBannerStore.getState().trackClick('nope')
    useBannerStore.getState().trackConversion('nope')
    expect(useBannerStore.getState().view.banners.length).toBe(bannerSampleBanners.length)
  })

  it('reset clears back to empty', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    useBannerStore.getState().reset()
    const s = useBannerStore.getState()
    expect(s.view.banners).toEqual([])
    expect(s.view.analytics.total).toBe(0)
  })
})
