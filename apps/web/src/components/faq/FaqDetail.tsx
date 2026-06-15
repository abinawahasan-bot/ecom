'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { FaqItemView } from './faq-types'

interface FaqDetailProps {
  item: FaqItemView | null
  onPublish: (id: string) => void
  onUnpublish: (id: string) => void
  onArchive: (id: string) => void
  onTrackView: (id: string) => void
  onVoteHelpful: (id: string, helpful: boolean) => void
}

export function FaqDetail({ item, onPublish, onUnpublish, onArchive, onTrackView, onVoteHelpful }: FaqDetailProps): JSX.Element {
  if (!item) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-faq-detail">Select a question to view details</div>
  }
  return (
    <div className="flex flex-col gap-4" data-testid="faq-detail" data-faq-id={item.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{item.questionNumber} · {item.categoryLabel}</span>
          <h2 className="text-lg font-semibold text-stone-900" data-testid="faq-detail-question">{item.question}</h2>
          <span className="text-xs text-stone-500">Locales: {item.localesLabel}</span>
        </div>
        <ToneBadge label={item.statusLabel} tone={item.tone} />
      </div>
      <div className="rounded-md border border-stone-200 bg-white p-4 text-sm text-stone-800 whitespace-pre-wrap" data-testid="faq-detail-answer">{item.answer}</div>
      <div className="grid grid-cols-2 gap-3 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Author:</span> {item.authorEmail}</div>
        <div><span className="font-semibold text-stone-800">Updated:</span> {item.updatedAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Published:</span> {item.publishedAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Tags:</span> {item.tags.length === 0 ? '—' : item.tags.join(', ')}</div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600 md:grid-cols-4">
        <Metric label="Views" value={item.viewCount.toLocaleString('en-US')} tone="info" />
        <Metric label="Helpful" value={item.helpfulCount.toLocaleString('en-US')} tone="success" />
        <Metric label="Not Helpful" value={item.notHelpfulCount.toLocaleString('en-US')} tone="danger" />
        <Metric label="Helpful Rate" value={item.helpfulRateLabel} tone={item.helpfulRate >= 0.8 ? 'success' : item.helpfulRate >= 0.5 ? 'info' : 'warning'} />
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {item.status === 'draft' || item.status === 'archived' ? <button type="button" onClick={() => onPublish(item.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-publish-faq">Publish</button> : null}
        {item.status === 'published' ? <button type="button" onClick={() => onUnpublish(item.id)} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100" data-testid="btn-unpublish-faq">Unpublish</button> : null}
        {item.status !== 'archived' ? <button type="button" onClick={() => onArchive(item.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-archive-faq">Archive</button> : null}
        <button type="button" onClick={() => onTrackView(item.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-view">+1 View</button>
        <button type="button" onClick={() => onVoteHelpful(item.id, true)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-vote-helpful">+1 Helpful</button>
        <button type="button" onClick={() => onVoteHelpful(item.id, false)} className="rounded-md border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-medium text-rose-800 hover:bg-rose-100" data-testid="btn-vote-not-helpful">+1 Not Helpful</button>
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
