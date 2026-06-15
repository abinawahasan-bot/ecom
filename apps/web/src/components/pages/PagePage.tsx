'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { PageAnalyticsPanel } from './PageAnalyticsPanel'
import { PageDetail } from './PageDetail'
import { PageList } from './PageList'
import { PageTabBar } from './PageTabBar'
import { usePagesStore } from './pages-store'
import { filterPagesByStatus, filterPagesByTemplate, pageStatusOptions, pageTemplateOptions } from './pages-types'
import type { PageTabDescriptor } from './PageTabBar'

export function PagePage(): JSX.Element {
  const view = usePagesStore((s) => s.view)
  const activeTab = usePagesStore((s) => s.activeTab)
  const setActiveTab = usePagesStore((s) => s.setActiveTab)
  const statusFilter = usePagesStore((s) => s.statusFilter)
  const setStatusFilter = usePagesStore((s) => s.setStatusFilter)
  const templateFilter = usePagesStore((s) => s.templateFilter)
  const setTemplateFilter = usePagesStore((s) => s.setTemplateFilter)
  const searchTerm = usePagesStore((s) => s.searchTerm)
  const setSearchTerm = usePagesStore((s) => s.setSearchTerm)
  const selectedPageId = usePagesStore((s) => s.selectedPageId)
  const selectPage = usePagesStore((s) => s.selectPage)
  const trackView = usePagesStore((s) => s.trackView)
  const trackShare = usePagesStore((s) => s.trackShare)

  const tabs = useMemo<PageTabDescriptor[]>(() => [
    { key: 'list', label: 'All pages', description: 'Browse the static page library', badge: view.pages.length },
    { key: 'navigation', label: 'Navigation', description: 'Top-level published pages', badge: view.navigationPages.length },
    { key: 'detail', label: 'Detail', description: 'Selected page', badge: selectedPageId !== null ? 1 : 0 },
    { key: 'analytics', label: 'Analytics', description: 'Views, shares, template mix', badge: view.pages.length },
  ], [view.pages.length, view.navigationPages.length, selectedPageId])

  const filtered = useMemo(() => {
    const byStatus = filterPagesByStatus(view.pages, statusFilter)
    const byTemplate = filterPagesByTemplate(byStatus, templateFilter as 'all' | 'about' | 'contact' | 'terms' | 'privacy' | 'cookies' | 'accessibility' | 'shipping' | 'returns' | 'payment' | 'warranty' | 'careers' | 'press' | 'stores' | 'sustainability' | 'loyalty' | 'gift_cards' | 'size_guide' | 'custom')
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return byTemplate
    return byTemplate.filter((p) => p.title.toLowerCase().includes(term) || p.excerpt.toLowerCase().includes(term) || p.slug.toLowerCase().includes(term) || p.seoKeywords.some((k) => k.toLowerCase().includes(term)))
  }, [view.pages, statusFilter, templateFilter, searchTerm])

  const selectedPage = view.pages.find((p) => p.id === selectedPageId) ?? null

  return (
    <div className="flex flex-col gap-4" data-testid="pages-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">Static Pages</h1>
        <p className="text-sm text-stone-500">Manage SEO-friendly pages — about, terms, sustainability, contact, careers — with multi-locale support and structured sections.</p>
      </header>
      <PageTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3">
              <label className="text-xs font-medium text-stone-600" htmlFor="page-search">Search</label>
              <input id="page-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search title, excerpt, slug, SEO keywords…" className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="page-search-input" />
              <label className="text-xs font-medium text-stone-600">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'draft' | 'published' | 'archived')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="page-status-filter">
                <option value="all">All</option>
                {pageStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="text-xs font-medium text-stone-600">Template</label>
              <select value={templateFilter} onChange={(e) => setTemplateFilter(e.target.value)} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="page-template-filter">
                <option value="all">All</option>
                {pageTemplateOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
            </div>
            <PageList pages={filtered} selectedId={selectedPageId} onSelect={selectPage} emptyLabel="No pages match filters" />
          </div>
          <div className="lg:col-span-2">
            <PageDetail page={selectedPage} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={trackView} onTrackShare={trackShare} />
          </div>
        </div>
      ) : null}
      {activeTab === 'navigation' ? (
        <div className="flex flex-col gap-3">
          <div className="rounded-md border border-stone-200 bg-white p-3 text-xs text-stone-500">
            Top-level published pages in navigation order. These power the site footer and main menu.
          </div>
          <PageList pages={view.navigationPages} selectedId={selectedPageId} onSelect={selectPage} emptyLabel="No navigation pages" />
        </div>
      ) : null}
      {activeTab === 'detail' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <PageList pages={filtered} selectedId={selectedPageId} onSelect={selectPage} emptyLabel="No pages" />
          <PageDetail page={selectedPage} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={trackView} onTrackShare={trackShare} />
        </div>
      ) : null}
      {activeTab === 'analytics' ? <PageAnalyticsPanel analytics={view.analytics} /> : null}
    </div>
  )
}
