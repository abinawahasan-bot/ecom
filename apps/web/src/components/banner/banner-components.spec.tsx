import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useBannerStore } from './banner-store'
import { bannerSampleBanners } from './banner-sample-data'
import { BannerList } from './BannerList'
import { BannerPreview } from './BannerPreview'
import { BannerAnalyticsPanel } from './BannerAnalyticsPanel'
import { BannerTabBar } from './BannerTabBar'
import { BannerPage } from './BannerPage'
import { ToneBadge } from './ToneBadge'
import { toBannerView } from './banner-types'
import { buildBannerAnalytics } from './banner-types'

const AT = '2025-06-01T00:00:00.000Z'

beforeEach(() => { _resetForTests(); useBannerStore.getState().reset() })
afterEach(() => { useBannerStore.getState().reset() })

describe('banner components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('BannerList empty + populated', () => {
    const { rerender } = render(<BannerList banners={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-banners')).toBeTruthy()
    const views = bannerSampleBanners.map((b) => toBannerView(b, AT))
    rerender(<BannerList banners={views} selectedId={views[0]?.id ?? null} onSelect={() => undefined} />)
    expect(screen.getByTestId('banner-list')).toBeTruthy()
  })

  it('BannerPreview empty + populated', () => {
    const { rerender } = render(<BannerPreview banner={null} onActivate={() => undefined} onPause={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onTrackClick={() => undefined} onTrackConversion={() => undefined} />)
    expect(screen.getByTestId('empty-banner-detail')).toBeTruthy()
    const v = toBannerView(bannerSampleBanners[0]!, AT)
    rerender(<BannerPreview banner={v} onActivate={() => undefined} onPause={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onTrackClick={() => undefined} onTrackConversion={() => undefined} />)
    expect(screen.getByTestId('banner-render')).toBeTruthy()
  })

  it('BannerAnalyticsPanel renders summary, top, by-placement', () => {
    const views = bannerSampleBanners.map((b) => toBannerView(b, AT))
    const a = buildBannerAnalytics(views, AT)
    render(<BannerAnalyticsPanel analytics={a} />)
    expect(screen.getByTestId('banner-analytics-summary')).toBeTruthy()
    expect(screen.getByTestId('banner-top-by-views')).toBeTruthy()
    expect(screen.getByTestId('banner-top-by-ctr')).toBeTruthy()
    expect(screen.getByTestId('banner-by-placement')).toBeTruthy()
  })

  it('BannerTabBar marks active tab', () => {
    const tabs = [
      { key: 'list' as const, label: 'Banners', description: 'l', badge: 6 },
      { key: 'preview' as const, label: 'Preview', description: 'p', badge: 6 },
      { key: 'analytics' as const, label: 'Analytics', description: 'a', badge: 6 },
    ]
    render(<BannerTabBar active="preview" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-preview').getAttribute('data-active')).toBe('true')
  })

  it('BannerPage renders and switches tabs', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    const { container } = render(<BannerPage />)
    expect(screen.getByTestId('banner-page')).toBeTruthy()
    expect(screen.getByTestId('banner-list')).toBeTruthy()
    act(() => { useBannerStore.getState().setActiveTab('preview') })
    expect(container.textContent).toContain('Manage placements') === false
    act(() => { useBannerStore.getState().setActiveTab('analytics') })
    expect(screen.getByTestId('banner-analytics-panel')).toBeTruthy()
  })

  it('BannerPage selectBanner updates preview', () => {
    useBannerStore.getState().hydrate(bannerSampleBanners)
    render(<BannerPage />)
    const first = useBannerStore.getState().view.banners[0]
    expect(first).toBeDefined()
    if (!first) return
    act(() => { useBannerStore.getState().selectBanner(first.id) })
    expect(screen.getByTestId('banner-render')).toBeTruthy()
  })
})
