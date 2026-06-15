'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BannerView } from './banner-types'

interface BannerPreviewProps {
  banner: BannerView | null
  onActivate: (id: string) => void
  onPause: (id: string) => void
  onArchive: (id: string) => void
  onTrackView: (id: string) => void
  onTrackClick: (id: string) => void
  onTrackConversion: (id: string) => void
}

export function BannerPreview({ banner, onActivate, onPause, onArchive, onTrackView, onTrackClick, onTrackConversion }: BannerPreviewProps): JSX.Element {
  if (!banner) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-banner-detail">Select a banner to preview</div>
  }
  return (
    <div className="flex flex-col gap-4" data-testid="banner-detail" data-banner-id={banner.id}>
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col gap-1">
          <span className="font-mono text-xs text-stone-500">{banner.bannerNumber} · Priority {banner.priority}</span>
          <h2 className="text-lg font-semibold text-stone-900">{banner.name}</h2>
          <span className="text-xs text-stone-500">{banner.placementLabel} · {banner.typeLabel} · {banner.audienceLabel}</span>
        </div>
        <ToneBadge label={banner.statusLabel} tone={banner.tone} />
      </div>
      <div
        className="flex flex-col items-center justify-center gap-2 rounded-md p-6 text-center"
        style={{ backgroundColor: banner.primaryColor, color: banner.textColor }}
        data-testid="banner-render"
      >
        <span className="text-xs uppercase tracking-wide opacity-70">{banner.typeLabel}</span>
        <span className="text-2xl font-bold">{banner.title}</span>
        <span className="text-sm opacity-90">{banner.subtitle}</span>
        <span className="mt-2 inline-block rounded-md bg-white/20 px-4 py-1.5 text-sm font-medium">{banner.ctaText}</span>
        <span className="text-[10px] opacity-70">{banner.imageAlt}</span>
      </div>
      <div className="grid grid-cols-2 gap-3 text-xs text-stone-600">
        <div><span className="font-semibold text-stone-800">Starts:</span> {banner.startsAtLabel}</div>
        <div><span className="font-semibold text-stone-800">Ends:</span> {banner.endsAtLabel}</div>
        <div><span className="font-semibold text-stone-800">In window:</span> {banner.isInWindow ? 'Yes' : 'No'}</div>
        <div><span className="font-semibold text-stone-800">Countries:</span> {banner.countries.length === 0 ? 'All' : banner.countries.join(', ')}</div>
        <div><span className="font-semibold text-stone-800">Segments:</span> {banner.segmentCodes.length === 0 ? 'All' : banner.segmentCodes.length}</div>
        <div><span className="font-semibold text-stone-800">Created by:</span> {banner.createdBy}</div>
      </div>
      <div className="grid grid-cols-2 gap-2 text-xs text-stone-600">
        <div className="rounded-md border border-stone-200 bg-white p-2"><div className="text-[10px] uppercase tracking-wide text-stone-500">Views</div><div className="text-base font-semibold text-stone-900">{banner.viewCount.toLocaleString('en-US')}</div></div>
        <div className="rounded-md border border-stone-200 bg-white p-2"><div className="text-[10px] uppercase tracking-wide text-stone-500">Clicks</div><div className="text-base font-semibold text-stone-900">{banner.clickCount.toLocaleString('en-US')}</div></div>
        <div className="rounded-md border border-stone-200 bg-white p-2"><div className="text-[10px] uppercase tracking-wide text-stone-500">CTR</div><div className="text-base font-semibold text-stone-900">{banner.ctrLabel}</div></div>
        <div className="rounded-md border border-stone-200 bg-white p-2"><div className="text-[10px] uppercase tracking-wide text-stone-500">CVR</div><div className="text-base font-semibold text-stone-900">{banner.cvrLabel}</div></div>
      </div>
      <div className="flex flex-wrap items-center gap-2 pt-2">
        {banner.status !== 'active' ? <button type="button" onClick={() => onActivate(banner.id)} className="rounded-md border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-medium text-emerald-800 hover:bg-emerald-100" data-testid="btn-activate-banner">Activate</button> : null}
        {banner.status === 'active' ? <button type="button" onClick={() => onPause(banner.id)} className="rounded-md border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-medium text-amber-800 hover:bg-amber-100" data-testid="btn-pause-banner">Pause</button> : null}
        <button type="button" onClick={() => onArchive(banner.id)} className="rounded-md border border-stone-200 bg-white px-3 py-1.5 text-xs font-medium text-stone-800 hover:bg-stone-50" data-testid="btn-archive-banner">Archive</button>
        <button type="button" onClick={() => onTrackView(banner.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-view">+1 View</button>
        <button type="button" onClick={() => onTrackClick(banner.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-click">+1 Click</button>
        <button type="button" onClick={() => onTrackConversion(banner.id)} className="rounded-md border border-sky-200 bg-sky-50 px-3 py-1.5 text-xs font-medium text-sky-800 hover:bg-sky-100" data-testid="btn-track-conversion">+1 Conversion</button>
      </div>
    </div>
  )
}
