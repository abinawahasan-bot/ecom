'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { StaticPageView } from './pages-types'

interface PageDetailProps {
  page: StaticPageView | null
  onPublish: (id: string) => void
  onUnpublish: (id: string) => void
  onArchive: (id: string) => void
  onTrackView: (id: string) => void
  onTrackShare: (id: string) => void
}

export function PageDetail({ page, onPublish, onUnpublish, onArchive, onTrackView, onTrackShare }: PageDetailProps): JSX.Element {
  if (!page) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-page-detail">Select a page to view details</div>
  }
  return (
    <div className="flex flex-col gap-4" data-testid="page-detail" data-page-id={page.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{page.pageNumber} · {page.templateLabel} · /{page.slug}</span>
          <h2 className="text-lg font-semibold text-stone-900" data-testid="page-detail-title">{page.title}</h2>
          <span className="text-xs text-stone-500">{page.readingTimeLabel} · {page.contentWordCount} words</span>
        </div>
        <ToneBadge label={page.statusLabel} tone={page.tone} />
      </div>
      <div className="rounded-md border border-stone-200 bg-white p-4 text-sm text-stone-800 whitespace-pre-wrap" data-testid="page-detail-excerpt">{page.excerpt}</div>
      <div className="rounded-md border border-stone-200 bg-white p-4 text-sm text-stone-800 whitespace-pre-wrap" data-testid="page-detail-content">{page.content}</div>

      {page.sections.length > 0 ? (
        <div className="flex flex-col gap-2" data-testid="page-sections">
          <h3 className="text-sm font-semibold text-stone-800">Sections ({page.sectionCount})</h3>
          {page.sections.map((s) => (
            <div key={s.id} className="rounded-md border border-stone-200 bg-white p-3" data-testid="page-section" data-section-type={s.type}>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-stone-700">#{s.order}</span>
                <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{s.typeLabel}</span>
                <span className="text-sm font-medium text-stone-900">{s.title}</span>
              </div>
              <p className="mt-1 text-xs text-stone-600">{s.bodyPreview}</p>
              {s.hasCta ? <span className="mt-1 inline-block rounded-md border border-sky-200 bg-sky-50 px-2 py-0.5 text-[10px] text-sky-700">CTA: {s.ctaLabel} → {s.ctaUrl}</span> : null}
            </div>
          ))}
        </div>
      ) : null}

      <div className="grid grid-cols-2 gap-3 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Author:</span> {page.authorEmail}</div>
        <div><span className="font-semibold text-stone-800">Updated:</span> {page.updatedAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Published:</span> {page.publishedAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Archived:</span> {page.archivedAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Scheduled:</span> {page.scheduledForLabel}</div>
        <div><span className="font-semibold text-stone-800">Locales:</span> {page.availableLocales.join(', ')}</div>
      </div>

      <div className="rounded-md border border-stone-200 bg-stone-50 p-3">
        <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-600">SEO</h3>
        <p className="mt-1 text-sm text-stone-800"><span className="text-stone-500">Title:</span> {page.seoTitle}</p>
        <p className="mt-0.5 text-sm text-stone-800"><span className="text-stone-500">Description:</span> {page.seoDescription}</p>
        <p className="mt-0.5 text-xs text-stone-500"><span className="text-stone-600">Keywords:</span> {page.seoKeywords.length === 0 ? '—' : page.seoKeywords.join(', ')}</p>
        {page.canonicalUrl ? <p className="mt-0.5 text-xs text-stone-500"><span className="text-stone-600">Canonical:</span> {page.canonicalUrl}</p> : null}
      </div>

      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 md:grid-cols-4">
        <Metric label="Views" value={page.viewCount.toLocaleString('en-US')} tone="info" />
        <Metric label="Shares" value={page.shareCount.toLocaleString('en-US')} tone="success" />
        <Metric label="Sections" value={page.sectionCount.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Locales" value={page.availableLocales.length.toString()} tone="info" />
      </div>

      <div className="flex flex-wrap items-center gap-2 pt-2">
        {page.status === 'draft' || page.status === 'archived' ? <button type="button" onClick={() => onPublish(page.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-publish-page">Publish</button> : null}
        {page.status === 'published' ? <button type="button" onClick={() => onUnpublish(page.id)} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100" data-testid="btn-unpublish-page">Unpublish</button> : null}
        {page.status !== 'archived' ? <button type="button" onClick={() => onArchive(page.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-archive-page">Archive</button> : null}
        <button type="button" onClick={() => onTrackView(page.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-view">+1 View</button>
        <button type="button" onClick={() => onTrackShare(page.id)} className="rounded-md border border-violet-200 bg-violet-50 px-3 py-1.5 text-xs font-medium text-violet-800 hover:bg-violet-100" data-testid="btn-track-share">+1 Share</button>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }): JSX.Element {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-2">
      <span className="text-[10px] uppercase tracking-wide text-stone-500">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-base font-semibold text-stone-900">{value}</span>
        {tone !== undefined ? <ToneBadge label="" tone={tone} /> : null}
      </div>
    </div>
  )
}
