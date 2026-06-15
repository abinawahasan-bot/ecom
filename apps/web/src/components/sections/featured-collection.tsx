'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowRight, ArrowUpRight } from 'lucide-react'
import { ProductCard, type ProductCardProps } from '@/components/ui/product-card'
import { cn } from '@/lib/utils'

export interface FeaturedCollectionProps {
  id?: string
  eyebrow?: string
  title: string
  description?: string
  href?: string
  hrefLabel?: string
  image?: { src: string; alt: string }
  products: ProductCardProps[]
  columns?: 2 | 3 | 4
  layout?: 'grid' | 'split'
  theme?: 'light' | 'paper'
  className?: string
}

const COLS: Record<NonNullable<FeaturedCollectionProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

export function FeaturedCollection({
  id,
  eyebrow,
  title,
  description,
  href,
  hrefLabel,
  image,
  products,
  columns = 3,
  layout = 'grid',
  theme = 'light',
  className,
}: FeaturedCollectionProps) {
  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="featured-collection"
      className={cn(
        'w-full',
        theme === 'paper' ? 'bg-paper-200' : 'bg-paper-100',
        className,
      )}
    >
      <div className="mx-auto w-full max-w-[1600px] px-6 py-16 sm:px-8 sm:py-20 lg:px-12 lg:py-24">
        <header className="mb-10 flex flex-col items-start justify-between gap-6 sm:flex-row sm:items-end">
          <div className="max-w-2xl">
            {eyebrow ? (
              <p className="mb-3 text-2xs font-medium uppercase tracking-widest text-ink-500">
                {eyebrow}
              </p>
            ) : null}
            <h2
              id={id ? `${id}-title` : undefined}
              data-testid="featured-collection-title"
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
              data-testid="featured-collection-cta"
              className="group inline-flex items-center gap-1.5 text-sm font-medium text-ink-900 underline-offset-4 transition-colors hover:underline focus:outline-none focus-visible:underline"
            >
              {hrefLabel ?? 'View all'}
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : null}
        </header>

        {layout === 'split' && image ? (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-[1fr_2fr] lg:gap-12">
            <Link
              href={href ?? '#'}
              data-testid="featured-collection-image-link"
              className="group relative block aspect-[3/4] overflow-hidden rounded-sm bg-paper-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <Image
                src={image.src}
                alt={image.alt}
                width={900}
                height={1200}
                sizes="(min-width: 1024px) 33vw, 100vw"
                className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.02]"
              />
              <span className="absolute right-3 top-3 inline-flex h-9 w-9 items-center justify-center rounded-full bg-paper-50/90 text-ink-900 backdrop-blur-sm transition-transform group-hover:scale-110">
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              </span>
            </Link>
            <div className={cn('grid gap-6 sm:gap-8', COLS[columns].replace('xl:grid-cols-4', 'lg:grid-cols-2'))}>
              {products.map(product => (
                <ProductCard key={product.id} {...product} />
              ))}
            </div>
          </div>
        ) : (
          <div className={cn('grid gap-6 sm:gap-8', COLS[columns])}>
            {products.map(product => (
              <ProductCard key={product.id} {...product} />
            ))}
          </div>
        )}
      </div>
    </section>
  )
}
