'use client'

import { useState } from 'react'
import { Share2, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ConfirmModal } from '@/components/ui/modal'
import { WishlistShareModal, type WishlistShareModalProps } from './wishlist-share-modal'

export interface WishlistHeaderProps {
  count: number
  title?: string
  subtitle?: string
  showShare?: boolean
  shareUrl?: string
  shareTitle?: string
  shareDescription?: string
  showClearAll?: boolean
  onClearAll?: () => void
  className?: string
}

export function WishlistHeader({
  count,
  title = 'Wishlist',
  subtitle,
  showShare = true,
  shareUrl,
  shareTitle,
  shareDescription,
  showClearAll = true,
  onClearAll,
  className,
}: WishlistHeaderProps): React.ReactElement {
  const [shareOpen, setShareOpen] = useState(false)
  const [clearOpen, setClearOpen] = useState(false)

  const handleClearConfirm = () => {
    onClearAll?.()
    setClearOpen(false)
  }

  return (
    <div className={cn('flex flex-col gap-4 border-b border-stone-200 pb-6 sm:flex-row sm:items-end sm:justify-between sm:gap-6', className)}>
      <div className="flex flex-col gap-1">
        <p className="text-2xs font-semibold uppercase tracking-widest text-ink-500">Saved for later</p>
        <h1 className="font-serif text-3xl text-ink-900 sm:text-4xl">{title}</h1>
        <p className="text-sm text-ink-500" aria-live="polite">
          {count} {count === 1 ? 'item' : 'items'}
          {subtitle ? <span className="text-ink-400"> · {subtitle}</span> : null}
        </p>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        {showShare && shareUrl ? (
          <button
            type="button"
            onClick={() => setShareOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
            Share wishlist
          </button>
        ) : null}
        {showClearAll && count > 0 ? (
          <button
            type="button"
            onClick={() => setClearOpen(true)}
            className="inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ember-600 hover:text-ember-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Clear all
          </button>
        ) : null}
      </div>
      {showShare && shareUrl ? (
        <WishlistShareModal
          open={shareOpen}
          onOpenChange={setShareOpen}
          url={shareUrl}
          title={shareTitle ?? 'My MERIDIAN Wishlist'}
          {...(shareDescription ? { description: shareDescription } : {})}
        />
      ) : null}
      {showClearAll ? (
        <ConfirmModal
          open={clearOpen}
          onOpenChange={setClearOpen}
          title="Clear your wishlist?"
          description={`This will remove all ${count} saved item${count === 1 ? '' : 's'}. You can save them again later.`}
          confirmLabel="Clear wishlist"
          cancelLabel="Keep items"
          destructive
          onConfirm={handleClearConfirm}
        />
      ) : null}
    </div>
  )
}

export type { WishlistShareModalProps }
