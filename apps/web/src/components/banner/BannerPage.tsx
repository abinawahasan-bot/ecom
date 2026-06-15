'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { BannerAnalyticsPanel } from './BannerAnalyticsPanel'
import { BannerList } from './BannerList'
import { BannerPreview } from './BannerPreview'
import { BannerTabBar } from './BannerTabBar'
import { useBannerStore } from './banner-store'
import { filterBannersByPlacement, filterBannersByStatus, bannerPlacementOptions, bannerStatusOptions } from './banner-types'
import type { BannerTabDescriptor } from './BannerTabBar'

export function BannerPage(): JSX.Element {
  const view = useBannerStore((s) => s.view)
  const activeTab = useBannerStore((s) => s.activeTab)
  const setActiveTab = useBannerStore((s) => s.setActiveTab)
  const statusFilter = useBannerStore((s) => s.statusFilter)
  const setStatusFilter = useBannerStore((s) => s.setStatusFilter)
  const placementFilter = useBannerStore((s) => s.placementFilter)
  const setPlacementFilter = useBannerStore((s) => s.setPlacementFilter)
  const searchTerm = useBannerStore((s) => s.searchTerm)
  const setSearchTerm = useBannerStore((s) => s.setSearchTerm)
  const selectedBannerId = useBannerStore((s) => s.selectedBannerId)
  const selectBanner = useBannerStore((s) => s.selectBanner)
  const trackView = useBannerStore((s) => s.trackView)
  const trackClick = useBannerStore((s) => s.trackClick)
  const trackConversion = useBannerStore((s) => s.trackConversion)

  const tabs = useMemo<BannerTabDescriptor[]>(() => [
    { key: 'list', label: 'Banners', description: 'Manage placements', badge: view.banners.length },
    { key: 'preview', label: 'Preview', description: 'Visual preview & metrics', badge: view.banners.length },
    { key: 'analytics', label: 'Analytics', description: 'Performance overview', badge: view.banners.length },
  ], [view.banners.length])

  const filtered = useMemo(() => {
    const byStatus = filterBannersByStatus(view.banners, statusFilter)
    const byPlace = filterBannersByPlacement(byStatus, placementFilter)
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return byPlace
    return byPlace.filter((b) => b.name.toLowerCase().includes(term) || b.title.toLowerCase().includes(term) || b.bannerNumber.toLowerCase().includes(term))
  }, [view.banners, statusFilter, placementFilter, searchTerm])

  const selectedBanner = view.banners.find((b) => b.id === selectedBannerId) ?? null

  return (
    <div className="flex flex-col gap-4" data-testid="banner-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">Banners & Promotions</h1>
        <p className="text-sm text-stone-500">Placement management, scheduling, and creative preview for MERIDIAN marketing.</p>
      </header>
      <BannerTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3">
              <label className="text-xs font-medium text-stone-600" htmlFor="banner-search">Search</label>
              <input id="banner-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search name, title, number…" className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="banner-search-input" />
              <label className="text-xs font-medium text-stone-600">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'draft' | 'scheduled' | 'active' | 'paused' | 'expired' | 'archived')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="banner-status-filter">
                <option value="all">All</option>
                {bannerStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="text-xs font-medium text-stone-600">Placement</label>
              <select value={placementFilter} onChange={(e) => setPlacementFilter(e.target.value as 'all' | 'homepage_hero' | 'homepage_secondary' | 'category_top' | 'cart_promo' | 'checkout_promo' | 'product_detail_promo' | 'search_top' | 'sidebar' | 'footer_promo' | 'header_announcement')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="banner-placement-filter">
                <option value="all">All</option>
                {bannerPlacementOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <BannerList banners={filtered} selectedId={selectedBannerId} onSelect={selectBanner} />
          </div>
          <div className="lg:col-span-2">
            <BannerPreview banner={selectedBanner} onActivate={() => undefined} onPause={() => undefined} onArchive={() => undefined} onTrackView={trackView} onTrackClick={trackClick} onTrackConversion={trackConversion} />
          </div>
        </div>
      ) : null}
      {activeTab === 'preview' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <BannerList banners={filtered} selectedId={selectedBannerId} onSelect={selectBanner} />
          <BannerPreview banner={selectedBanner} onActivate={() => undefined} onPause={() => undefined} onArchive={() => undefined} onTrackView={trackView} onTrackClick={trackClick} onTrackConversion={trackConversion} />
        </div>
      ) : null}
      {activeTab === 'analytics' ? <BannerAnalyticsPanel analytics={view.analytics} /> : null}
    </div>
  )
}
