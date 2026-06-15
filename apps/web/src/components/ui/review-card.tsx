'use client'

import { useState } from 'react'
import { ThumbsUp, MessageCircle, Flag, ChevronLeft, ChevronRight, BadgeCheck } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ReviewCardProps {
  id: string
  author: { name: string; avatarUrl?: string; verifiedBuyer?: boolean; reviewCount?: number }
  rating: number
  title: string
  body: string
  createdAt: string | Date
  variant?: 'product' | 'seller'
  photos?: { src: string; alt: string }[]
  helpfulCount?: number
  onHelpful?: () => void
  onReport?: () => void
  helpfulLoading?: boolean
  className?: string
  attributes?: { label: string; value: string }[]
  locale?: string
  size?: 'sm' | 'md'
  showActions?: boolean
  sellerReply?: { author: string; body: string; createdAt: string | Date }
}

function formatDate(date: string | Date, locale = 'en-US'): string {
  const d = typeof date === 'string' ? new Date(date) : date
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
}

function StarRow({ value, size = 14 }: { value: number; size?: number }): React.ReactElement {
  return (
    <span
      role="group"
      aria-label={`Rating: ${value} out of 5`}
      className="inline-flex items-center text-ember-600"
    >
      <span aria-hidden="true" className="inline-flex items-center">
        {Array.from({ length: 5 }).map((_, i) => (
          <span
            key={i}
            style={{ width: size, height: size }}
            className={cn('inline-block leading-none', i < Math.round(value) ? 'opacity-100' : 'opacity-25')}
          >
            ★
          </span>
        ))}
      </span>
    </span>
  )
}

function Avatar({ name, url }: { name: string; url?: string | undefined }): React.ReactElement {
  const initials = name
    .split(' ')
    .map(p => p.charAt(0))
    .slice(0, 2)
    .join('')
    .toUpperCase()
  if (url) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img src={url} alt="" className="h-9 w-9 flex-shrink-0 rounded-full object-cover" />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full bg-paper-200 text-2xs font-semibold uppercase tracking-wider text-ink-700"
    >
      {initials}
    </span>
  )
}

export function ReviewCard({
  id,
  author,
  rating,
  title,
  body,
  createdAt,
  variant = 'product',
  photos = [],
  helpfulCount = 0,
  onHelpful,
  onReport,
  helpfulLoading = false,
  className,
  attributes,
  locale,
  size = 'md',
  showActions = true,
  sellerReply,
}: ReviewCardProps) {
  const [photoIndex, setPhotoIndex] = useState(0)
  const [helpful, setHelpful] = useState(false)
  const [localCount, setLocalCount] = useState(helpfulCount)

  const handleHelpful = () => {
    if (!onHelpful) return
    setHelpful(v => {
      const next = !v
      setLocalCount(c => c + (next ? 1 : -1))
      return next
    })
    onHelpful()
  }

  const padding = size === 'sm' ? 'p-4' : 'p-6'

  return (
    <article
      className={cn('rounded-sm border border-stone-200 bg-paper-50', padding, className)}
      aria-labelledby={`review-${id}-title`}
    >
      <header className="flex items-start gap-3">
        <Avatar name={author.name} url={author.avatarUrl} />
        <div className="flex flex-1 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink-900">
            <span className="font-medium">{author.name}</span>
            {author.verifiedBuyer ? (
              <span className="inline-flex items-center gap-1 rounded-sm bg-sage-50 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-sage-700">
                <BadgeCheck className="h-3 w-3" aria-hidden="true" />
                Verified
              </span>
            ) : null}
            {author.reviewCount !== undefined ? (
              <span className="text-xs text-ink-500">· {author.reviewCount} reviews</span>
            ) : null}
          </div>
          <div className="flex items-center gap-2">
            <StarRow value={rating} />
            <time dateTime={typeof createdAt === 'string' ? createdAt : createdAt.toISOString()} className="text-2xs uppercase tracking-wider text-ink-500">
              {formatDate(createdAt, locale)}
            </time>
            {variant === 'seller' ? (
              <span className="rounded-sm bg-paper-200 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-ink-700">
                Seller review
              </span>
            ) : null}
          </div>
        </div>
      </header>
      <div className="mt-4 flex flex-col gap-2">
        <h3 id={`review-${id}-title`} className="font-serif text-base text-ink-900">
          {title}
        </h3>
        <p className="text-sm leading-relaxed text-ink-700">{body}</p>
      </div>
      {attributes && attributes.length > 0 ? (
        <dl className="mt-4 grid grid-cols-2 gap-x-6 gap-y-1.5 text-2xs uppercase tracking-wider sm:grid-cols-3">
          {attributes.map(attr => (
            <div key={attr.label} className="flex flex-col">
              <dt className="text-ink-500">{attr.label}</dt>
              <dd className="text-sm normal-case tracking-normal text-ink-900">{attr.value}</dd>
            </div>
          ))}
        </dl>
      ) : null}
      {photos.length > 0 ? (
        <div className="mt-4 flex flex-col gap-2">
          <div className="relative overflow-hidden rounded-sm bg-paper-200" aria-roledescription="carousel">
            <ul role="list" className="flex snap-x snap-mandatory overflow-x-auto scroll-smooth" style={{ scrollbarWidth: 'thin' }}>
              {photos.map((photo) => (
                <li key={photo.src} className="relative h-40 w-full flex-shrink-0 snap-center sm:h-48">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.src} alt={photo.alt} className="h-full w-full object-cover" />
                </li>
              ))}
            </ul>
            {photos.length > 1 ? (
              <>
                <button
                  type="button"
                  onClick={() => setPhotoIndex(i => Math.max(0, i - 1))}
                  disabled={photoIndex === 0}
                  aria-label="Previous photo"
                  className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/90 text-ink-700 transition-colors hover:bg-paper-50 disabled:opacity-40"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => setPhotoIndex(i => Math.min(photos.length - 1, i + 1))}
                  disabled={photoIndex >= photos.length - 1}
                  aria-label="Next photo"
                  className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/90 text-ink-700 transition-colors hover:bg-paper-50 disabled:opacity-40"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-ink-900/80 px-2 py-0.5 text-2xs text-paper-50">
                  {photoIndex + 1} / {photos.length}
                </div>
              </>
            ) : null}
          </div>
        </div>
      ) : null}
      {sellerReply ? (
        <aside className="mt-4 rounded-sm border-l-2 border-stone-300 bg-paper-200/40 p-3 text-sm text-ink-700">
          <header className="mb-1 flex items-center gap-2 text-2xs uppercase tracking-wider text-ink-500">
            <MessageCircle className="h-3 w-3" aria-hidden="true" />
            {sellerReply.author} · {formatDate(sellerReply.createdAt, locale)}
          </header>
          <p>{sellerReply.body}</p>
        </aside>
      ) : null}
      {showActions ? (
        <footer className="mt-4 flex flex-wrap items-center gap-4 border-t border-stone-200 pt-4 text-xs text-ink-700">
          <button
            type="button"
            onClick={handleHelpful}
            disabled={helpfulLoading}
            aria-pressed={helpful}
            className={cn(
              'inline-flex items-center gap-1.5 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline disabled:opacity-50',
              helpful ? 'text-ink-900' : '',
            )}
          >
            <ThumbsUp className={cn('h-3.5 w-3.5', helpful ? 'fill-ink-900' : '')} aria-hidden="true" />
            Helpful{localCount > 0 ? ` (${localCount})` : ''}
          </button>
          {onReport ? (
            <button
              type="button"
              onClick={onReport}
              className="inline-flex items-center gap-1.5 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
            >
              <Flag className="h-3.5 w-3.5" aria-hidden="true" />
              Report
            </button>
          ) : null}
        </footer>
      ) : null}
    </article>
  )
}
