'use client'

import Link from 'next/link'
import { Sparkles, ArrowRight } from 'lucide-react'
import { ProductCard, type ProductCardProps } from '@/components/ui/product-card'
import { cn } from '@/lib/utils'

export interface NewArrivalsProps {
  id?: string
  eyebrow?: string
  title?: string
  description?: string
  products: ProductCardProps[]
  href?: string
  hrefLabel?: string
  columns?: 2 | 3 | 4
  showNewBadge?: boolean
  theme?: 'light' | 'paper'
  className?: string
}

const COLS: Record<NonNullable<NewArrivalsProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

function NewBadge() {
  return (
    <span
      aria-hidden="true"
      className="absolute left-3 top-3 z-10 inline-flex h-7 items-center gap-1 rounded-full bg-sage-700 px-2.5 text-2xs font-semibold uppercase tracking-wider text-paper-50 shadow-sm"
    >
      <Sparkles className="h-3 w-3" aria-hidden="true" />
      New
    </span>
  )
}

export function NewArrivals({
  id,
  eyebrow = 'Just landed',
  title = 'New arrivals',
  description,
  products,
  href,
  hrefLabel,
  columns = 4,
  showNewBadge = true,
  theme = 'light',
  className,
}: NewArrivalsProps) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="new-arrivals"
      className={cn('w-full', theme === 'paper' ? 'bg-paper-200' : 'bg-paper-100', className)}
    >
      <div className="mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <header className="mb-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            <p className="mb-3 text-2xs font-medium uppercase tracking-widest text-ink-500">
              {eyebrow}
            </p>
            <h2
              id={id ? `${id}-title` : undefined}
              data-testid="new-arrivals-title"
              className="font-serif text-3xl font-light tracking-tighter text-ink-900 sm:text-4xl lg:text-5xl"
            >
              {title}
            </h2>
            {description ? (
              <p className="mt-3 max-w-prose text-sm leading-relaxed text-ink-600 sm:text-base">
                {description}
              </p>
            ) : null}
          </div>
          {href ? (
            <Link
              href={href}
              data-testid="new-arrivals-cta"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-900 underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
            >
              {hrefLabel ?? 'See everything new'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        <div className={cn('grid gap-6 sm:gap-8', COLS[columns])}>
          {products.map(product => (
            <div key={product.id} className="relative">
              {showNewBadge ? <NewBadge /> : null}
              <ProductCard {...product} />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
