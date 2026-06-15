'use client'

import Link from 'next/link'
import { useState, type ReactNode } from 'react'
import { Heart, Plus, Eye } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ProductImage {
  src: string
  alt: string
}

export interface ProductCardProps {
  id: string
  href: string
  title: string
  subtitle?: string
  slug?: string
  price: ProductCardPrice
  compareAtPrice?: ProductCardPrice
  currency?: string
  images: ProductImage[]
  imageAspect?: 'square' | 'portrait' | 'landscape'
  badge?: ReactNode
  rating?: { value: number; count: number }
  colors?: { label: string; value: string }[]
  activeColor?: string
  onColorChange?: (value: string) => void
  onQuickAdd?: () => void
  onToggleWishlist?: () => void
  inWishlist?: boolean
  showQuickAdd?: boolean
  showWishlist?: boolean
  outOfStock?: boolean
  className?: string
  imagePriority?: boolean
  alt?: string
}

export interface ProductCardPrice {
  amount: number
  currency: string
  formatted?: string
}

const ASPECT: Record<NonNullable<ProductCardProps['imageAspect']>, string> = {
  square: 'aspect-square',
  portrait: 'aspect-[4/5]',
  landscape: 'aspect-[3/2]',
}

function formatPrice(price: ProductCardPrice): string {
  if (price.formatted) return price.formatted
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: price.currency,
      maximumFractionDigits: price.amount % 1 === 0 ? 0 : 2,
    }).format(price.amount)
  } catch {
    return `${price.amount} ${price.currency}`
  }
}

export function ProductCard({
  id,
  href,
  title,
  subtitle,
  price,
  compareAtPrice,
  images,
  imageAspect = 'portrait',
  badge,
  rating,
  colors,
  activeColor,
  onColorChange,
  onQuickAdd,
  onToggleWishlist,
  inWishlist = false,
  showQuickAdd = true,
  showWishlist = true,
  outOfStock = false,
  className,
  imagePriority = false,
}: ProductCardProps) {
  const [hoverIndex, setHoverIndex] = useState(0)
  const primaryImage = images[0]
  const hoverImage = images[1]
  const displayedImage = hoverImage && hoverIndex === 1 ? hoverImage : primaryImage
  const onSale = compareAtPrice && compareAtPrice.amount > price.amount
  const reviewLabel = rating
    ? `Rated ${rating.value.toFixed(1)} out of 5, based on ${rating.count} review${rating.count === 1 ? '' : 's'}`
    : undefined

  return (
    <article
      className={cn('group flex flex-col gap-3', className)}
      aria-labelledby={`product-${id}-title`}
    >
      <div
        className={cn(
          'relative overflow-hidden rounded-sm bg-paper-200',
          ASPECT[imageAspect],
        )}
        onMouseEnter={() => setHoverIndex(1)}
        onMouseLeave={() => setHoverIndex(0)}
      >
        <Link
          href={href}
          aria-label={`${title}${subtitle ? `, ${subtitle}` : ''}`}
          className="absolute inset-0 z-0"
        />
        {displayedImage ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={displayedImage.src}
            alt={displayedImage.alt}
            loading={imagePriority ? 'eager' : 'lazy'}
            decoding="async"
            className={cn(
              'h-full w-full object-cover transition-opacity duration-500',
              hoverImage && hoverIndex === 1 ? 'opacity-100' : 'opacity-100',
            )}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-ink-400">
            Image coming soon
          </div>
        )}
        <div className="pointer-events-none absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {badge}
          {onSale ? (
            <span className="rounded-sm bg-ember-600 px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-paper-50">
              Sale
            </span>
          ) : null}
          {outOfStock ? (
            <span className="rounded-sm bg-ink-900 px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-paper-50">
              Out of stock
            </span>
          ) : null}
        </div>
        <div className="pointer-events-none absolute right-3 top-3 flex flex-col items-end gap-2">
          {showWishlist && onToggleWishlist ? (
            <button
              type="button"
              onClick={onToggleWishlist}
              aria-pressed={inWishlist}
              aria-label={inWishlist ? `Remove ${title} from wishlist` : `Add ${title} to wishlist`}
              className="pointer-events-auto flex h-9 w-9 items-center justify-center rounded-full bg-paper-50/90 text-ink-700 backdrop-blur-sm transition-colors hover:bg-paper-50 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <Heart className={cn('h-4 w-4', inWishlist ? 'fill-ember-600 text-ember-600' : '')} aria-hidden="true" />
            </button>
          ) : null}
          <Link
            href={href}
            aria-label={`Quick view ${title}`}
            className="pointer-events-auto hidden h-9 w-9 items-center justify-center rounded-full bg-paper-50/90 text-ink-700 backdrop-blur-sm transition-colors hover:bg-paper-50 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 group-hover:flex"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
        {showQuickAdd && onQuickAdd && !outOfStock ? (
          <div className="pointer-events-none absolute inset-x-3 bottom-3 translate-y-2 opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100">
            <button
              type="button"
              onClick={onQuickAdd}
              className="pointer-events-auto inline-flex h-10 w-full items-center justify-center gap-2 rounded-sm bg-ink-900 px-4 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Quick add
            </button>
          </div>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-col">
            <h3 id={`product-${id}-title`} className="text-sm font-medium text-ink-900">
              <Link href={href} className="focus:outline-none focus-visible:underline">
                {title}
              </Link>
            </h3>
            {subtitle ? <p className="text-xs text-ink-500">{subtitle}</p> : null}
          </div>
          <div className="flex items-baseline gap-2 text-right">
            <span className="text-sm font-medium text-ink-900" aria-label={`Price ${formatPrice(price)}`}>
              {formatPrice(price)}
            </span>
            {onSale && compareAtPrice ? (
              <span className="text-xs text-ink-500 line-through" aria-label={`Was ${formatPrice(compareAtPrice)}`}>
                {formatPrice(compareAtPrice)}
              </span>
            ) : null}
          </div>
        </div>
        {rating ? (
          <div className="flex items-center gap-1.5 text-2xs text-ink-500" aria-label={reviewLabel}>
            <span aria-hidden="true" className="text-ember-600">
              {Array.from({ length: 5 }).map((_, i) => (
                <span key={i} className={cn('inline-block', i < Math.round(rating.value) ? 'opacity-100' : 'opacity-30')}>
                  ★
                </span>
              ))}
            </span>
            <span>({rating.count})</span>
          </div>
        ) : null}
        {colors && colors.length > 0 ? (
          <ul role="list" className="mt-1 flex flex-wrap items-center gap-1.5" aria-label="Available colors">
            {colors.map(color => {
              const isActive = activeColor === color.value || (!activeColor && color === colors[0])
              return (
                <li key={color.value}>
                  <button
                    type="button"
                    onClick={() => onColorChange?.(color.value)}
                    aria-label={color.label}
                    aria-pressed={isActive}
                    title={color.label}
                    className={cn(
                      'block h-5 w-5 rounded-full border border-stone-300 transition-transform focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                      isActive ? 'scale-110 ring-2 ring-ink-900 ring-offset-2 ring-offset-paper-50' : 'hover:scale-110',
                    )}
                    style={{ backgroundColor: color.value }}
                  />
                </li>
              )
            })}
          </ul>
        ) : null}
      </div>
    </article>
  )
}
