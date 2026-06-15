'use client'

import type { JSX } from 'react'
import { BannerCard } from './BannerCard'
import type { BannerView } from './banner-types'

interface BannerListProps {
  banners: BannerView[]
  selectedId: string | null
  onSelect: (id: string) => void
}

export function BannerList({ banners, selectedId, onSelect }: BannerListProps): JSX.Element {
  if (banners.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-banners">No banners</div>
  }
  return (
    <div className="flex flex-col gap-2" data-testid="banner-list">
      {banners.map((b) => (
        <BannerCard key={b.id} banner={b} selected={selectedId === b.id} onClick={onSelect} />
      ))}
    </div>
  )
}
