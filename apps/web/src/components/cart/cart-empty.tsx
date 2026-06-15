'use client'

import Link from 'next/link'
import { ShoppingBag, ArrowRight } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CartEmptyProps {
  title?: string
  message?: string
  ctaHref?: string
  ctaLabel?: string
  secondaryHref?: string
  secondaryLabel?: string
  suggestionHref?: string
  suggestionLabel?: string
  className?: string
}

export function CartEmpty({
  title = 'Your bag is empty',
  message = 'Browse our latest arrivals and add a few favorites. Your selections will appear here.',
  ctaHref = '/shop',
  ctaLabel = 'Start shopping',
  secondaryHref,
  secondaryLabel,
  suggestionHref = '/wishlist',
  suggestionLabel = 'View your wishlist',
  className,
}: CartEmptyProps): React.ReactElement {
  return (
    <div
      className={cn(
        'flex flex-col items-center gap-6 border border-dashed border-stone-300 bg-paper-50 px-6 py-16 text-center sm:py-20',
        className,
      )}
      role="status"
    >
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-paper-200">
        <ShoppingBag className="h-7 w-7 text-ink-700" aria-hidden="true" />
      </div>
      <div className="flex flex-col items-center gap-2">
        <h2 className="font-serif text-2xl text-ink-900 sm:text-3xl">{title}</h2>
        <p className="max-w-md text-sm text-ink-500 sm:text-base">{message}</p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href={ctaHref}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          <span>{ctaLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </Link>
        {secondaryHref && secondaryLabel ? (
          <Link
            href={secondaryHref}
            className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm border border-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            <span>{secondaryLabel}</span>
          </Link>
        ) : null}
      </div>
      {suggestionHref && suggestionLabel ? (
        <Link
          href={suggestionHref}
          className="text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
        >
          {suggestionLabel}
        </Link>
      ) : null}
    </div>
  )
}
