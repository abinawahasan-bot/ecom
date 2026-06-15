import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, usePagesStore } from './pages-store'
import { pagesSampleSeed } from './pages-sample-data'
import { PageList } from './PageList'
import { PageDetail } from './PageDetail'
import { PageAnalyticsPanel } from './PageAnalyticsPanel'
import { PageTabBar } from './PageTabBar'
import { PagePage } from './PagePage'
import { ToneBadge } from './ToneBadge'
import { buildStaticPageAnalytics, toStaticPageView } from './pages-types'

beforeEach(() => { _resetForTests(); usePagesStore.getState().reset() })
afterEach(() => { usePagesStore.getState().reset() })

describe('pages components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('PageList empty + populated', () => {
    const { rerender } = render(<PageList pages={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-pages')).toBeTruthy()
    const views = pagesSampleSeed.pages.map(toStaticPageView)
    rerender(<PageList pages={views} selectedId={views[0]?.id ?? null} onSelect={() => undefined} />)
    expect(screen.getByTestId('page-list')).toBeTruthy()
  })

  it('PageDetail empty + populated', () => {
    const { rerender } = render(<PageDetail page={null} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onTrackShare={() => undefined} />)
    expect(screen.getByTestId('empty-page-detail')).toBeTruthy()
    const v = toStaticPageView(pagesSampleSeed.pages[0]!)
    rerender(<PageDetail page={v} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onTrackShare={() => undefined} />)
    expect(screen.getByTestId('page-detail-title')).toBeTruthy()
    expect(screen.getByTestId('page-detail-content')).toBeTruthy()
  })

  it('PageAnalyticsPanel renders summary, top, by-template, by-status', () => {
    const views = pagesSampleSeed.pages.map(toStaticPageView)
    const a = buildStaticPageAnalytics(views)
    render(<PageAnalyticsPanel analytics={a} />)
    expect(screen.getByTestId('page-analytics-summary')).toBeTruthy()
    expect(screen.getByTestId('page-top-viewed')).toBeTruthy()
    expect(screen.getByTestId('page-by-template')).toBeTruthy()
    expect(screen.getByTestId('page-by-status')).toBeTruthy()
  })

  it('PageTabBar marks active tab', () => {
    const tabs = [
      { key: 'list' as const, label: 'List', description: 'l', badge: 4 },
      { key: 'detail' as const, label: 'Detail', description: 'd', badge: 0 },
      { key: 'analytics' as const, label: 'Analytics', description: 'a', badge: 4 },
      { key: 'navigation' as const, label: 'Nav', description: 'n', badge: 1 },
    ]
    render(<PageTabBar active="detail" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-detail').getAttribute('data-active')).toBe('true')
  })

  it('PagePage renders and switches tabs', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    render(<PagePage />)
    expect(screen.getByTestId('pages-page')).toBeTruthy()
    expect(screen.getByTestId('page-list')).toBeTruthy()
    act(() => { usePagesStore.getState().setActiveTab('analytics') })
    expect(screen.getByTestId('page-analytics-panel')).toBeTruthy()
  })

  it('PagePage selectPage shows detail in list view', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    render(<PagePage />)
    const first = usePagesStore.getState().view.pages[0]
    expect(first).toBeDefined()
    if (!first) return
    act(() => { usePagesStore.getState().selectPage(first.id) })
    expect(screen.getByTestId('page-detail')).toBeTruthy()
  })

  it('PagePage navigation tab lists top-level pages', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    render(<PagePage />)
    act(() => { usePagesStore.getState().setActiveTab('navigation') })
    expect(screen.getByTestId('page-list')).toBeTruthy()
  })

  it('PagePage search filter narrows results', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    render(<PagePage />)
    act(() => { usePagesStore.getState().setSearchTerm('sustainability') })
    const items = screen.getAllByTestId('page-title')
    expect(items.length).toBeGreaterThan(0)
    expect(items.some((el) => el.textContent?.includes('Sustainability'))).toBe(true)
  })
})

describe('usePagesStore', () => {
  beforeEach(() => { _resetForTests(); usePagesStore.getState().reset() })
  afterEach(() => { usePagesStore.getState().reset() })

  it('starts empty', () => {
    const s = usePagesStore.getState()
    expect(s.hydrated).toBe(false)
    expect(s.view.pages).toEqual([])
  })

  it('hydrate populates view', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    const s = usePagesStore.getState()
    expect(s.hydrated).toBe(true)
    expect(s.view.pages.length).toBe(pagesSampleSeed.pages.length)
    expect(s.view.navigationPages.length).toBeGreaterThan(0)
  })

  it('tabs, filters, search, select', () => {
    const fn = usePagesStore.getState()
    fn.setActiveTab('analytics')
    expect(usePagesStore.getState().activeTab).toBe('analytics')
    fn.setStatusFilter('published')
    expect(usePagesStore.getState().statusFilter).toBe('published')
    fn.setTemplateFilter('about')
    expect(usePagesStore.getState().templateFilter).toBe('about')
    fn.setSearchTerm('q')
    expect(usePagesStore.getState().searchTerm).toBe('q')
    fn.selectPage('x')
    expect(usePagesStore.getState().selectedPageId).toBe('x')
  })

  it('trackView and trackShare increment and update view', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    const p = usePagesStore.getState().view.pages[0]
    expect(p).toBeDefined()
    if (!p) return
    const v = p.viewCount
    const s = p.shareCount
    usePagesStore.getState().trackView(p.id)
    usePagesStore.getState().trackShare(p.id)
    const updated = usePagesStore.getState().view.pages.find((x) => x.id === p.id)
    expect(updated?.viewCount).toBe(v + 1)
    expect(updated?.shareCount).toBe(s + 1)
  })

  it('track on missing is a no-op', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    usePagesStore.getState().trackView('nope')
    usePagesStore.getState().trackShare('nope')
    expect(usePagesStore.getState().view.pages.length).toBe(pagesSampleSeed.pages.length)
  })

  it('reset clears back to empty', () => {
    usePagesStore.getState().hydrate({ pages: pagesSampleSeed.pages })
    usePagesStore.getState().reset()
    const s = usePagesStore.getState()
    expect(s.view.pages).toEqual([])
    expect(s.activeTab).toBe('list')
    expect(s.statusFilter).toBe('all')
    expect(s.searchTerm).toBe('')
  })
})
