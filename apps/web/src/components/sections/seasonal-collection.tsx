'use client'

import Link from 'next/link'
import Image from 'next/image'
import { ArrowUpRight, Calendar } from 'lucide-react'
import { ProductCard, type ProductCardProps } from '@/components/ui/product-card'
import { cn } from '@/lib/utils'

export interface SeasonalCollectionProps {
  id?: string
  season: string
  title: string
  subtitle?: string
  body?: string
  startsAt?: string | Date
  endsAt?: string | Date
  image: { src: string; alt: string }
  imageSide?: 'left' | 'right'
  products: ProductCardProps[]
  href?: string
  ctaLabel?: string
  theme?: 'light' | 'dark' | 'paper' | 'autumn' | 'winter' | 'spring' | 'summer'
  className?: string
}

const THEME_STYLES: Record<NonNullable<SeasonalCollectionProps['theme']>, { container: string; accent: string }> = {
  light: { container: 'bg-paper-100 text-ink-900', accent: 'text-ember-600' },
  dark: { container: 'bg-ink-900 text-paper-100', accent: 'text-ember-300' },
  paper: { container: 'bg-paper-200 text-ink-900', accent: 'text-ember-700' },
  autumn: { container: 'bg-[#f4ece1] text-[#3a2418]', accent: 'text-[#9a4f1f]' },
  winter: { container: 'bg-[#eef2f5] text-[#1a2532]', accent: 'text-[#3a5a7a]' },
  spring: { container: 'bg-[#f1f3ed] text-[#2a3322]', accent: 'text-[#6b7a5c]' },
  summer: { container: 'bg-[#fef7e8] text-[#3a2a18]', accent: 'text-[#c4884a]' },
}

function formatDateRange(start?: string | Date, end?: string | Date): string {
  if (!start && !end) return ''
  const opts: Intl.DateTimeFormatOptions = { month: 'long', day: 'numeric', year: 'numeric' }
  const s = start ? new Date(start) : null
  const e = end ? new Date(end) : null
  if (s && e) {
    const sameMonth = s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()
    if (sameMonth) {
      return `${s.toLocaleDateString('en-US', { month: 'long', day: 'numeric' })}–${e.getDate()}, ${e.getFullYear()}`
    }
    return `${s.toLocaleDateString('en-US', opts)} – ${e.toLocaleDateString('en-US', opts)}`
  }
  if (s) return s.toLocaleDateString('en-US', opts)
  if (e) return `Through ${e.toLocaleDateString('en-US', opts)}`
  return ''
}

export function SeasonalCollection({
  id,
  season,
  title,
  subtitle,
  body,
  startsAt,
  endsAt,
  image,
  imageSide = 'right',
  products,
  href,
  ctaLabel,
  theme = 'light',
  className,
}: SeasonalCollectionProps) {
  const styles = THEME_STYLES[theme]
  const range = formatDateRange(startsAt, endsAt)
  const isImageLeft = imageSide === 'left'

  return (
    <section
      id={id}
      aria-labelledby={id ? `${id}-title` : undefined}
      data-testid="seasonal-collection"
      className={cn('relative w-full overflow-hidden', styles.container, className)}
    >
      <div className="mx-auto grid w-full max-w-[1600px] items-center gap-0 px-0 sm:px-0 lg:grid-cols-2">
        <div
          className={cn(
            'relative aspect-[4/5] w-full overflow-hidden bg-paper-200 sm:aspect-[3/4] lg:aspect-auto lg:h-full',
            isImageLeft ? 'lg:order-1' : 'lg:order-2',
          )}
        >
          <Image
            src={image.src}
            alt={image.alt}
            width={1200}
            height={1500}
            sizes="(min-width: 1024px) 50vw, 100vw"
            className="h-full w-full object-cover"
          />
        </div>

        <div
          className={cn(
            'flex flex-col gap-6 px-6 py-16 sm:px-8 sm:py-20 lg:px-16 lg:py-24',
            isImageLeft ? 'lg:order-2' : 'lg:order-1',
          )}
        >
          <div className="flex flex-col gap-2">
            <p
              data-testid="seasonal-collection-season"
              className={cn('text-2xs font-semibold uppercase tracking-widest', styles.accent)}
            >
              {season}
            </p>
            {range ? (
              <p className="inline-flex items-center gap-1.5 text-2xs uppercase tracking-wider opacity-60">
                <Calendar className="h-3 w-3" aria-hidden="true" />
                {range}
              </p>
            ) : null}
          </div>

          <h2
            id={id ? `${id}-title` : undefined}
            data-testid="seasonal-collection-title"
            className="font-serif text-3xl font-light tracking-tighter sm:text-4xl lg:text-5xl xl:text-6xl"
          >
            {title}
            {subtitle ? (
              <span className="block font-serif font-light italic opacity-70">
                {subtitle}
              </span>
            ) : null}
          </h2>

          {body ? (
            <p className="max-w-md text-sm leading-relaxed opacity-80 sm:text-base">
              {body}
            </p>
          ) : null}

          <div
            data-testid="seasonal-collection-products"
            className="mt-4 grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2"
          >
            {products.slice(0, 4).map(product => (
              <ProductCard key={product.id} {...product} imageAspect="square" />
            ))}
          </div>

          {href ? (
            <Link
              href={href}
              data-testid="seasonal-collection-cta"
              className="group mt-2 inline-flex h-12 w-fit items-center gap-2 rounded-sm border border-current px-6 text-sm font-medium tracking-wide transition-colors hover:bg-ink-900 hover:text-paper-100 hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-current focus-visible:ring-offset-2 focus-visible:ring-offset-current"
            >
              {ctaLabel ?? `Shop ${season.toLowerCase()}`}
              <ArrowUpRight className="h-4 w-4 transition-transform group-hover:-translate-y-0.5 group-hover:translate-x-0.5" aria-hidden="true" />
            </Link>
          ) : null}
        </div>
      </div>
    </section>
  )
}
