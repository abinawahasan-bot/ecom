'use client'

import Link from 'next/link'
import { Heart, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface WishlistEmptyProps {
  title?: string
  message?: string
  ctaHref?: string
  ctaLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
  className?: string
  icon?: React.ReactNode
  suggestionHref?: string
  suggestionLabel?: string
}

export function WishlistEmpty({
  title = 'Your wishlist is empty',
  message = 'Save the pieces you love for later. Tap the heart icon on any product to add it here.',
  ctaHref = '/shop',
  ctaLabel = 'Start shopping',
  secondaryHref,
  secondaryLabel,
  className,
  icon,
  suggestionHref = '/shop/new-arrivals',
  suggestionLabel = 'View new arrivals',
}: WishlistEmptyProps): React.ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center gap-6 rounded-sm border border-stone-200 bg-paper-50 px-6 py-16 text-center sm:py-24',
        className,
      )}
      role="status"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-paper-200 text-ink-700">
        {icon ?? <Heart className="h-7 w-7" aria-hidden="true" />}
      </div>
      <div className="flex max-w-md flex-col gap-2">
        <h2 className="font-serif text-2xl text-ink-900 sm:text-3xl">{title}</h2>
        <p className="text-sm text-ink-500">{message}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href={ctaHref}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-sm font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          {ctaLabel}
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        {secondaryHref ? (
          <Link
            href={secondaryHref}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-6 text-sm font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            {secondaryLabel}
          </Link>
        ) : null}
      </div>
      {suggestionHref ? (
        <Link
          href={suggestionHref}
          className="text-xs uppercase tracking-widest text-ink-500 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
        >
          Or browse {suggestionLabel.toLowerCase()}
        </Link>
      ) : null}
    </div>
  )
}
