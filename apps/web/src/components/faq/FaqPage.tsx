'use client'

import type { JSX } from 'react'
import { useMemo } from 'react'
import { FaqAnalyticsPanel } from './FaqAnalyticsPanel'
import { FaqDetail } from './FaqDetail'
import { FaqList } from './FaqList'
import { FaqTabBar } from './FaqTabBar'
import { useFaqStore } from './faq-store'
import { faqStatusOptions, filterFaqItemsByCategory, filterFaqItemsByStatus } from './faq-types'
import type { FaqTabDescriptor } from './FaqTabBar'

export function FaqPage(): JSX.Element {
  const view = useFaqStore((s) => s.view)
  const activeTab = useFaqStore((s) => s.activeTab)
  const setActiveTab = useFaqStore((s) => s.setActiveTab)
  const statusFilter = useFaqStore((s) => s.statusFilter)
  const setStatusFilter = useFaqStore((s) => s.setStatusFilter)
  const categoryFilter = useFaqStore((s) => s.categoryFilter)
  const setCategoryFilter = useFaqStore((s) => s.setCategoryFilter)
  const searchTerm = useFaqStore((s) => s.searchTerm)
  const setSearchTerm = useFaqStore((s) => s.setSearchTerm)
  const selectedFaqId = useFaqStore((s) => s.selectedFaqId)
  const selectFaq = useFaqStore((s) => s.selectFaq)
  const trackView = useFaqStore((s) => s.trackView)
  const voteHelpful = useFaqStore((s) => s.voteHelpful)

  const tabs = useMemo<FaqTabDescriptor[]>(() => [
    { key: 'list', label: 'Questions', description: 'Browse FAQ knowledge base', badge: view.items.length },
    { key: 'detail', label: 'Detail', description: 'Selected question', badge: selectedFaqId !== null ? 1 : 0 },
    { key: 'analytics', label: 'Analytics', description: 'Engagement & quality', badge: view.items.length },
  ], [view.items.length, selectedFaqId])

  const filtered = useMemo(() => {
    const byStatus = filterFaqItemsByStatus(view.items, statusFilter)
    const byCat = filterFaqItemsByCategory(byStatus, categoryFilter)
    const term = searchTerm.trim().toLowerCase()
    if (term.length === 0) return byCat
    return byCat.filter((i) => i.question.toLowerCase().includes(term) || i.answer.toLowerCase().includes(term) || i.tags.some((t) => t.toLowerCase().includes(term)))
  }, [view.items, statusFilter, categoryFilter, searchTerm])

  const selectedItem = view.items.find((i) => i.id === selectedFaqId) ?? null

  return (
    <div className="flex flex-col gap-4" data-testid="faq-page">
      <header className="flex flex-col gap-1 border-b border-stone-200 pb-3">
        <h1 className="text-2xl font-semibold text-stone-900">FAQ Knowledge Base</h1>
        <p className="text-sm text-stone-500">Multi-locale FAQ management, helpfulness tracking, and search analytics for MERIDIAN customer support.</p>
      </header>
      <FaqTabBar active={activeTab} onChange={setActiveTab} tabs={tabs} />
      {activeTab === 'list' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div className="lg:col-span-1 flex flex-col gap-3">
            <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-3">
              <label className="text-xs font-medium text-stone-600" htmlFor="faq-search">Search</label>
              <input id="faq-search" type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search questions, answers, tags…" className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="faq-search-input" />
              <label className="text-xs font-medium text-stone-600">Status</label>
              <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as 'all' | 'draft' | 'published' | 'archived')} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="faq-status-filter">
                <option value="all">All</option>
                {faqStatusOptions().map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
              </select>
              <label className="text-xs font-medium text-stone-600">Category</label>
              <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-md border border-stone-200 px-2 py-1.5 text-sm" data-testid="faq-category-filter">
                <option value="all">All</option>
                {view.categories.map((c) => <option key={c.id} value={c.id}>{c.label} ({c.itemCount})</option>)}
              </select>
            </div>
            <FaqList items={filtered} selectedId={selectedFaqId} onSelect={selectFaq} />
          </div>
          <div className="lg:col-span-2">
            <FaqDetail item={selectedItem} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={trackView} onVoteHelpful={voteHelpful} />
          </div>
        </div>
      ) : null}
      {activeTab === 'detail' ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <FaqList items={filtered} selectedId={selectedFaqId} onSelect={selectFaq} />
          <FaqDetail item={selectedItem} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={trackView} onVoteHelpful={voteHelpful} />
        </div>
      ) : null}
      {activeTab === 'analytics' ? <FaqAnalyticsPanel analytics={view.analytics} /> : null}
    </div>
  )
}
