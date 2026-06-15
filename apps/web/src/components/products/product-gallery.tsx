'use client'

import { useEffect, useState, useRef, type KeyboardEvent } from 'react'
import Image from 'next/image'
import { ChevronLeft, ChevronRight, ZoomIn, X, Maximize2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ProductGalleryImage {
  src: string
  alt: string
  width: number
  height: number
  type?: 'image' | 'video'
  posterSrc?: string
}

export interface ProductGalleryProps {
  images: ProductGalleryImage[]
  productName: string
  layout?: 'grid' | 'stacked' | 'carousel'
  aspect?: 'square' | 'portrait' | 'landscape'
  showThumbnails?: boolean
  showZoom?: boolean
  showFullscreen?: boolean
  badge?: React.ReactNode
  priority?: boolean
  className?: string
  sizes?: string
  ariaLabel?: string
}

const ASPECT_CLASSES: Record<NonNullable<ProductGalleryProps['aspect']>, string> = {
  square: 'aspect-square',
  portrait: 'aspect-[4/5]',
  landscape: 'aspect-[3/2]',
}

function clamp(n: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, n))
}

export function ProductGallery({
  images,
  productName,
  layout = 'grid',
  aspect = 'portrait',
  showThumbnails = true,
  showZoom = true,
  showFullscreen = true,
  badge,
  priority = false,
  className,
  sizes = '(min-width: 1024px) 50vw, 100vw',
  ariaLabel,
}: ProductGalleryProps): React.ReactElement {
  const [activeIndex, setActiveIndex] = useState(0)
  const [zoomed, setZoomed] = useState(false)
  const [fullscreen, setFullscreen] = useState(false)
  const [hoverPos, setHoverPos] = useState<{ x: number; y: number } | null>(null)
  const mainRef = useRef<HTMLDivElement>(null)

  const safeIndex = clamp(activeIndex, 0, Math.max(0, images.length - 1))
  const current = images[safeIndex]

  const goPrev = () => {
    setActiveIndex(i => (i - 1 + images.length) % images.length)
  }
  const goNext = () => {
    setActiveIndex(i => (i + 1) % images.length)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'ArrowLeft') {
      e.preventDefault()
      goPrev()
    } else if (e.key === 'ArrowRight') {
      e.preventDefault()
      goNext()
    } else if (e.key === 'Escape' && fullscreen) {
      e.preventDefault()
      setFullscreen(false)
    }
  }

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!zoomed || !mainRef.current) return
    const rect = mainRef.current.getBoundingClientRect()
    const x = ((e.clientX - rect.left) / rect.width) * 100
    const y = ((e.clientY - rect.top) / rect.height) * 100
    setHoverPos({ x: clamp(x, 0, 100), y: clamp(y, 0, 100) })
  }

  useEffect(() => {
    if (fullscreen) {
      const original = document.body.style.overflow
      document.body.style.overflow = 'hidden'
      return () => {
        document.body.style.overflow = original
      }
    }
    return undefined
  }, [fullscreen])

  if (images.length === 0) {
    return (
      <div
        role="img"
        aria-label={`${productName} — no images available`}
        className={cn(
          'flex w-full items-center justify-center rounded-sm border border-stone-200 bg-paper-200 text-sm text-ink-500',
          ASPECT_CLASSES[aspect],
          className,
        )}
      >
        No image
      </div>
    )
  }

  const isStacked = layout === 'stacked' && images.length > 1
  const showThumbsRail = showThumbnails && images.length > 1 && layout !== 'carousel'

  return (
    <div
      data-testid="product-gallery"
      role="region"
      aria-label={ariaLabel ?? `${productName} image gallery`}
      className={cn('flex w-full flex-col gap-3', className)}
    >
      <div
        className={cn(
          'grid gap-3',
          isStacked ? 'grid-cols-1' : 'grid-cols-1',
        )}
      >
        {isStacked ? (
          <div className="flex flex-col gap-3" data-testid="product-gallery-stacked">
            {images.map((image, idx) => (
              <div
                key={`${image.src}-${idx}`}
                className={cn(
                  'relative w-full overflow-hidden rounded-sm border border-stone-200 bg-paper-200',
                  ASPECT_CLASSES[aspect],
                )}
              >
                <Image
                  src={image.src}
                  alt={image.alt || `${productName} — image ${idx + 1}`}
                  fill
                  sizes={sizes}
                  priority={priority && idx === 0}
                  className="object-cover"
                />
                {badge && idx === 0 ? (
                  <div className="absolute left-3 top-3 z-10">{badge}</div>
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className={cn('grid gap-3', showThumbsRail ? 'lg:grid-cols-[80px_1fr]' : 'grid-cols-1')}>
            {showThumbsRail ? (
              <ol
                role="tablist"
                aria-label="Product image thumbnails"
                aria-orientation="vertical"
                className="order-2 flex gap-2 overflow-x-auto lg:order-1 lg:flex-col lg:overflow-y-auto"
                style={{ scrollbarWidth: 'thin' }}
              >
                {images.map((image, idx) => {
                  const isActive = idx === safeIndex
                  return (
                    <li key={`thumb-${image.src}-${idx}`} className="flex-shrink-0">
                      <button
                        type="button"
                        role="tab"
                        aria-selected={isActive}
                        aria-controls="product-gallery-main"
                        aria-label={`View image ${idx + 1}: ${image.alt || productName}`}
                        tabIndex={isActive ? 0 : -1}
                        onClick={() => setActiveIndex(idx)}
                        className={cn(
                          'relative h-16 w-16 overflow-hidden rounded-sm border-2 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-1',
                          isActive
                            ? 'border-ink-900'
                            : 'border-stone-200 hover:border-stone-400',
                        )}
                      >
                        <Image
                          src={image.src}
                          alt=""
                          fill
                          sizes="64px"
                          className="object-cover"
                        />
                      </button>
                    </li>
                  )
                })}
              </ol>
            ) : null}
            <div
              ref={mainRef}
              id="product-gallery-main"
              role="tabpanel"
              tabIndex={0}
              aria-label={`Image ${safeIndex + 1} of ${images.length}: ${current?.alt ?? productName}`}
              onKeyDown={handleKeyDown}
              onMouseMove={handleMouseMove}
              onMouseLeave={() => setHoverPos(null)}
              className={cn(
                'group/main relative order-1 w-full overflow-hidden rounded-sm border border-stone-200 bg-paper-200',
                ASPECT_CLASSES[aspect],
                zoomed ? 'cursor-zoom-out' : showZoom ? 'cursor-zoom-in' : '',
              )}
            >
              {current ? (
                <Image
                  src={current.src}
                  alt={current.alt || `${productName} — image ${safeIndex + 1}`}
                  fill
                  sizes={sizes}
                  priority={priority}
                  className={cn(
                    'object-cover transition-transform duration-300',
                    zoomed && hoverPos ? 'scale-150' : 'scale-100',
                  )}
                  style={
                    zoomed && hoverPos
                      ? { transformOrigin: `${hoverPos.x}% ${hoverPos.y}%` }
                      : undefined
                  }
                />
              ) : null}
              {badge ? (
                <div className="absolute left-3 top-3 z-10">{badge}</div>
              ) : null}
              {images.length > 1 ? (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Previous image"
                    className="absolute left-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/90 text-ink-900 transition-opacity hover:bg-paper-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:opacity-40 lg:opacity-0 lg:group-hover/main:opacity-100"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Next image"
                    className="absolute right-2 top-1/2 z-10 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/90 text-ink-900 transition-opacity hover:bg-paper-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 lg:opacity-0 lg:group-hover/main:opacity-100"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <div className="absolute bottom-3 left-1/2 z-10 -translate-x-1/2 rounded-full bg-ink-900/80 px-2.5 py-1 text-2xs font-medium text-paper-50">
                    {safeIndex + 1} / {images.length}
                  </div>
                </>
              ) : null}
              <div className="absolute right-2 top-2 z-10 flex flex-col gap-1.5 opacity-0 transition-opacity group-hover/main:opacity-100 focus-within:opacity-100">
                {showZoom ? (
                  <button
                    type="button"
                    onClick={() => setZoomed(z => !z)}
                    aria-label={zoomed ? 'Zoom out' : 'Zoom in'}
                    aria-pressed={zoomed}
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-paper-50/90 text-ink-900 transition-colors hover:bg-paper-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                    <ZoomIn className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
                {showFullscreen ? (
                  <button
                    type="button"
                    onClick={() => setFullscreen(true)}
                    aria-label="Open fullscreen viewer"
                    className="flex h-9 w-9 items-center justify-center rounded-full bg-paper-50/90 text-ink-900 transition-colors hover:bg-paper-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                    <Maximize2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                ) : null}
              </div>
            </div>
          </div>
        )}
      </div>

      {fullscreen && current ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${productName} fullscreen image viewer`}
          onKeyDown={handleKeyDown}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-ink-900/95 p-4"
        >
          <button
            type="button"
            onClick={() => setFullscreen(false)}
            aria-label="Close fullscreen viewer"
            className="absolute right-4 top-4 z-10 flex h-10 w-10 items-center justify-center rounded-full bg-paper-50/10 text-paper-50 transition-colors hover:bg-paper-50/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
          {images.length > 1 ? (
            <>
              <button
                type="button"
                onClick={goPrev}
                aria-label="Previous image"
                className="absolute left-4 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/10 text-paper-50 transition-colors hover:bg-paper-50/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
              >
                <ChevronLeft className="h-6 w-6" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={goNext}
                aria-label="Next image"
                className="absolute right-4 top-1/2 z-10 flex h-12 w-12 -translate-y-1/2 items-center justify-center rounded-full bg-paper-50/10 text-paper-50 transition-colors hover:bg-paper-50/20 focus:outline-none focus-visible:ring-2 focus-visible:ring-paper-50"
              >
                <ChevronRight className="h-6 w-6" aria-hidden="true" />
              </button>
            </>
          ) : null}
          <div className="relative h-full max-h-[85vh] w-full max-w-7xl">
            <Image
              src={current.src}
              alt={current.alt || `${productName} — image ${safeIndex + 1}`}
              fill
              sizes="100vw"
              className="object-contain"
            />
          </div>
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 rounded-full bg-paper-50/10 px-3 py-1.5 text-xs text-paper-50">
            {safeIndex + 1} / {images.length}
          </div>
        </div>
      ) : null}
    </div>
  )
}
