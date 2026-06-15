'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BannerView } from './banner-types'
import { formatDateTime } from '@/lib/banner'

interface BannerCardProps {
  banner: BannerView
  selected: boolean
  onClick: (id: string) => void
}

export function BannerCard({ banner, selected, onClick }: BannerCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onClick(banner.id)}
      data-selected={selected}
      data-banner-id={banner.id}
      className={`flex w-full items-center justify-between gap-4 rounded-md border px-4 py-3 text-left transition-colors ${selected ? 'border-stone-900 bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-400'}`}
    >
      <div className="flex flex-col gap-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="font-mono text-xs text-stone-500">{banner.bannerNumber}</span>
          <ToneBadge label={banner.statusLabel} tone={banner.tone} />
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{banner.placementLabel}</span>
          <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{banner.typeLabel}</span>
        </div>
        <span className="text-sm font-semibold text-stone-900">{banner.title}</span>
        <span className="text-xs text-stone-500">{banner.name} · {banner.audienceLabel}</span>
      </div>
      <div className="flex flex-col items-end gap-0.5 text-right text-xs text-stone-500">
        <span className="font-mono text-stone-700">Priority {banner.priority}</span>
        <span>{banner.viewCount.toLocaleString('en-US')} views</span>
        <span>CTR {banner.ctrLabel} · CVR {banner.cvrLabel}</span>
        <span className="text-[10px]">{formatDateTime(banner.startsAt)} → {banner.endsAt !== undefined ? formatDateTime(banner.endsAt) : 'open'}</span>
      </div>
    </button>
  )
}
