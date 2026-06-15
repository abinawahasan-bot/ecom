'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  Heart,
  Truck,
  Share2,
  Leaf,
  Ruler,
  Recycle,
  Check,
  Plus,
  Minus,
  Star,
  Copy,
  ChevronRight,
} from 'lucide-react'
import { Button, Modal } from '@/components/ui'
import { ProductGallery } from './product-gallery'
import {
  VariantSelection,
  QuantityStepper,
  findOption,
  type ProductVariantSelection,
} from './variant-selection'
import { cn } from '@/lib/utils'
import type { CompleteProductProps } from './product-types'

function formatPrice(p: { amount: number; currency: string; formatted?: string }): string {
  if (p.formatted) return p.formatted
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: p.currency }).format(p.amount)
  } catch {
    return `${p.amount.toFixed(2)} ${p.currency}`
  }
}

function AccordionItem({
  title,
  id,
  children,
  defaultOpen = false,
}: {
  title: string
  id: string
  children: ReactNode
  defaultOpen?: boolean
}): React.ReactElement {
  const [open, setOpen] = useState(defaultOpen)
  const reactId = `accordion-${id}`
  return (
    <div className="border-b border-stone-200">
      <h3>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls={`${reactId}-panel`}
          id={`${reactId}-trigger`}
          className="flex w-full items-center justify-between gap-3 py-4 text-left text-sm font-medium text-ink-900 transition-colors hover:text-ink-700 focus:outline-none focus-visible:underline"
        >
          {title}
          {open ? <Minus className="h-4 w-4" aria-hidden="true" /> : <Plus className="h-4 w-4" aria-hidden="true" />}
        </button>
      </h3>
      <div
        id={`${reactId}-panel`}
        role="region"
        aria-labelledby={`${reactId}-trigger`}
        hidden={!open}
        className="pb-4 text-sm leading-relaxed text-ink-700"
      >
        {children}
      </div>
    </div>
  )
}

function StarRatingDisplay({ value, count }: { value: number; count: number }): React.ReactElement {
  return (
    <div className="inline-flex items-center gap-1.5">
      <span
        className="inline-flex items-center text-ember-600"
        role="img"
        aria-label={`${value} out of 5 stars`}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <Star
            key={i}
            className={cn(
              'h-3.5 w-3.5',
              i < Math.round(value) ? 'fill-current' : 'fill-stone-200 text-stone-200',
            )}
            aria-hidden="true"
          />
        ))}
      </span>
      <span className="text-xs text-ink-700">
        {value.toFixed(1)} ({count.toLocaleString()})
      </span>
    </div>
  )
}

const SUSTAINABILITY_ICON_MAP = {
  leaf: Leaf,
  recycle: Recycle,
  ruler: Ruler,
  water: Leaf,
  sun: Leaf,
  check: Check,
} as const

const SHIPPING_ICON_MAP = {
  truck: Truck,
  box: Truck,
  plane: Truck,
  calendar: Truck,
  globe: Truck,
} as const

export function ProductDetail({
  product,
  onAddToCart,
  onAddToWishlist,
  onVariantChange,
  inWishlist = false,
  quantity: quantityProp,
  onQuantityChange,
  addingToCart = false,
  recentlyViewed = [],
  className,
  relatedProducts = [],
  showShippingCalculator = true,
  socialShare,
}: CompleteProductProps): React.ReactElement {
  const [selections, setSelections] = useState<ProductVariantSelection[]>([])
  const [internalQty, setInternalQty] = useState(quantityProp ?? 1)
  const [shareOpen, setShareOpen] = useState(false)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    if (quantityProp !== undefined && quantityProp !== internalQty) {
      setInternalQty(quantityProp)
    }
  }, [quantityProp, internalQty])

  useEffect(() => {
    onVariantChange?.(selections)
  }, [selections, onVariantChange])

  const allVariantsSelected = useMemo(() => {
    if (product.variants.length === 0) return true
    return product.variants.every(g => selections.some(s => s.groupId === g.id))
  }, [selections, product.variants])

  const isFullySelected = allVariantsSelected
  const isAddToCartDisabled =
    !product.inStock || addingToCart || (product.variants.length > 0 && !isFullySelected)

  const handleAdd = () => {
    if (isAddToCartDisabled) return
    onAddToCart?.({
      productId: product.id,
      selections,
      quantity: internalQty,
    })
  }

  const handleSelections = (next: ProductVariantSelection[]) => {
    setSelections(next)
  }

  const handleCopy = async () => {
    if (!socialShare) return
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard) {
        await navigator.clipboard.writeText(socialShare.url)
        setCopied(true)
        setTimeout(() => setCopied(false), 2000)
      }
    } catch {
      setCopied(false)
    }
  }

  const isLowStock = product.lowStockThreshold !== undefined && product.availableCount !== undefined && product.availableCount <= product.lowStockThreshold

  return (
    <article
      data-testid="product-detail"
      className={cn('flex w-full flex-col gap-8 lg:gap-12', className)}
    >
      <nav aria-label="Breadcrumb" className="px-4 sm:px-6 lg:px-0">
        <ol className="flex flex-wrap items-center gap-1.5 text-xs text-ink-500">
          {product.breadcrumbs.map((crumb, idx) => (
            <li key={crumb.href} className="inline-flex items-center gap-1.5">
              {idx > 0 ? <ChevronRight className="h-3 w-3" aria-hidden="true" /> : null}
              {idx === product.breadcrumbs.length - 1 ? (
                <span aria-current="page" className="text-ink-700">{crumb.label}</span>
              ) : (
                <Link href={crumb.href} className="hover:text-ink-700 focus:outline-none focus-visible:underline">
                  {crumb.label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-0">
        <section
          aria-label={`${product.name} gallery`}
          className="lg:col-span-7"
        >
          <ProductGallery
            images={product.images}
            productName={product.name}
            layout="grid"
            aspect="portrait"
            priority
          />
        </section>

        <aside className="flex flex-col gap-6 lg:col-span-5">
          <header className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-2xs uppercase tracking-wider text-ink-500">
              <span>{product.brand}</span>
              <span aria-hidden="true">·</span>
              <span>{product.category}</span>
              <span aria-hidden="true">·</span>
              <span data-testid="product-sku">SKU {product.sku}</span>
            </div>
            <h1 data-testid="product-name" className="font-serif text-3xl text-ink-900 sm:text-4xl">
              {product.name}
            </h1>
            <div className="flex flex-wrap items-center gap-3">
              <StarRatingDisplay value={product.rating.value} count={product.rating.count} />
              {product.releaseDate ? (
                <span className="text-2xs uppercase tracking-wider text-ink-500">
                  Released {new Date(product.releaseDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
                </span>
              ) : null}
            </div>
            <p className="text-sm text-ink-500">{product.shortDescription}</p>
          </header>

          <div className="flex flex-col gap-1.5" data-testid="product-price">
            <div className="flex items-baseline gap-3">
              <span className="font-serif text-2xl text-ink-900">
                {formatPrice(product.price)}
              </span>
              {product.compareAtPrice ? (
                <span className="text-sm text-ink-500 line-through">
                  {formatPrice(product.compareAtPrice)}
                </span>
              ) : null}
              {product.compareAtPrice ? (
                <span className="rounded-sm bg-ember-50 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-ember-700">
                  Save {Math.round((1 - product.price.amount / product.compareAtPrice.amount) * 100)}%
                </span>
              ) : null}
            </div>
            {product.inStock ? (
              <p className={cn('text-xs', isLowStock ? 'text-ember-700' : 'text-sage-700')}>
                {isLowStock
                  ? `Only ${product.availableCount} left in stock — order soon`
                  : 'In stock and ready to ship'}
              </p>
            ) : (
              <p className="text-xs text-ember-700">Out of stock — sign up to be notified</p>
            )}
          </div>

          {product.variants.length > 0 ? (
            <VariantSelection
              groups={product.variants}
              selected={selections}
              onChange={handleSelections}
            />
          ) : null}

          <div className="flex flex-col gap-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <QuantityStepper
                value={internalQty}
                onChange={q => {
                  setInternalQty(q)
                  onQuantityChange?.(q)
                }}
                disabled={!product.inStock}
                label="Quantity"
              />
              <Button
                onClick={handleAdd}
                isLoading={addingToCart}
                disabled={isAddToCartDisabled}
                size="lg"
                className="flex-1"
                data-testid="add-to-cart"
                fullWidth
              >
                {product.inStock
                  ? isFullySelected
                    ? `Add to cart · ${formatPrice({
                        amount: product.price.amount * internalQty,
                        currency: product.currency,
                      })}`
                    : 'Select options'
                  : 'Notify me'}
              </Button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <Button
                variant="outline"
                size="md"
                onClick={() => onAddToWishlist?.(product.id)}
                aria-pressed={inWishlist}
                leftIcon={<Heart className={cn('h-4 w-4', inWishlist ? 'fill-ember-600 text-ember-600' : '')} />}
                data-testid="add-to-wishlist"
              >
                {inWishlist ? 'Saved' : 'Save'}
              </Button>
              {socialShare ? (
                <Button
                  variant="outline"
                  size="md"
                  onClick={() => setShareOpen(true)}
                  leftIcon={<Share2 className="h-4 w-4" />}
                  data-testid="share-product"
                >
                  Share
                </Button>
              ) : (
                <Button variant="outline" size="md" disabled leftIcon={<Share2 className="h-4 w-4" />}>
                  Share
                </Button>
              )}
            </div>
          </div>

          {product.sustainability.length > 0 ? (
            <ul
              aria-label="Sustainability highlights"
              className="grid grid-cols-1 gap-2 sm:grid-cols-3"
            >
              {product.sustainability.map(tag => {
                const Icon = SUSTAINABILITY_ICON_MAP[tag.icon ?? 'check']
                return (
                  <li
                    key={tag.label}
                    className="flex items-center gap-2 rounded-sm border border-stone-200 bg-paper-100 px-3 py-2 text-xs text-ink-700"
                  >
                    <Icon className="h-3.5 w-3.5 text-sage-700" aria-hidden="true" />
                    <span>{tag.label}</span>
                  </li>
                )
              })}
            </ul>
          ) : null}

          {showShippingCalculator && product.shipping.length > 0 ? (
            <div className="flex flex-col gap-2">
              <h2 className="text-2xs font-medium uppercase tracking-wider text-ink-500">
                Shipping & returns
              </h2>
              <ul className="flex flex-col divide-y divide-stone-200 rounded-sm border border-stone-200 bg-paper-50">
                {product.shipping.map(item => {
                  const Icon = SHIPPING_ICON_MAP[item.icon ?? 'truck']
                  return (
                    <li key={item.label} className="flex items-start gap-3 p-3 text-xs">
                      <Icon className="mt-0.5 h-4 w-4 flex-shrink-0 text-ink-700" aria-hidden="true" />
                      <div>
                        <p className="font-medium text-ink-900">{item.label}</p>
                        <p className="text-ink-500">{item.detail}</p>
                      </div>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>

      <section
        aria-label="Product details"
        className="grid grid-cols-1 gap-8 px-4 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-0"
      >
        <div className="flex flex-col gap-3 lg:col-span-7">
          <h2 className="text-2xs font-medium uppercase tracking-wider text-ink-500">
            Description
          </h2>
          <div className="prose prose-sm max-w-none text-ink-700">{product.longDescription}</div>
          {product.highlights.length > 0 ? (
            <ul className="mt-3 flex flex-col gap-2">
              {product.highlights.map(h => (
                <li key={h} className="flex items-start gap-2 text-sm text-ink-700">
                  <Check className="mt-0.5 h-4 w-4 flex-shrink-0 text-sage-700" aria-hidden="true" />
                  <span>{h}</span>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex flex-col gap-4 lg:col-span-5">
          {product.specs.length > 0 ? (
            <div>
              <h2 className="mb-2 text-2xs font-medium uppercase tracking-wider text-ink-500">
                Specifications
              </h2>
              <dl className="grid grid-cols-1 gap-y-2 rounded-sm border border-stone-200 bg-paper-50 p-4 sm:grid-cols-2">
                {product.specs.map(spec => (
                  <div key={spec.label} className="flex flex-col">
                    <dt className="text-2xs uppercase tracking-wider text-ink-500">{spec.label}</dt>
                    <dd className="text-sm text-ink-900">{spec.value}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ) : null}
          {product.fitNotes ? (
            <div className="rounded-sm border border-stone-200 bg-paper-200/40 p-4">
              <h2 className="mb-1 text-2xs font-medium uppercase tracking-wider text-ink-500">
                Fit
              </h2>
              <p className="text-sm text-ink-700">{product.fitNotes}</p>
            </div>
          ) : null}
        </div>
      </section>

      {product.accordions.length > 0 ? (
        <section
          aria-label="Product information accordions"
          className="mx-4 rounded-sm border border-stone-200 px-4 sm:mx-6 sm:px-6 lg:mx-0 lg:px-6"
        >
          {product.accordions.map(item => (
            <AccordionItem key={item.id} title={item.title} id={item.id} {...(item.defaultOpen !== undefined ? { defaultOpen: item.defaultOpen } : {})}>
              {item.content}
            </AccordionItem>
          ))}
        </section>
      ) : null}

      {recentlyViewed.length > 0 ? (
        <section aria-label="Recently viewed" className="mx-4 sm:mx-6 lg:mx-0">
          <h2 className="mb-3 text-2xs font-medium uppercase tracking-wider text-ink-500">
            Recently viewed
          </h2>
          <ul className="flex gap-3 overflow-x-auto pb-2" style={{ scrollbarWidth: 'thin' }}>
            {recentlyViewed.map(item => (
              <li key={item.id} className="flex-shrink-0">
                <Link
                  href={item.href}
                  className="group flex w-24 flex-col gap-1.5 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  <span className="relative block aspect-square overflow-hidden rounded-sm bg-paper-200">
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      fill
                      sizes="96px"
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                  </span>
                  <span className="line-clamp-2 text-xs text-ink-700">{item.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {relatedProducts.length > 0 ? (
        <section aria-label="Related products" className="mx-4 sm:mx-6 lg:mx-0">
          <h2 className="mb-3 text-2xs font-medium uppercase tracking-wider text-ink-500">
            You may also like
          </h2>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4">
            {relatedProducts.map(item => (
              <li key={item.id}>
                <Link
                  href={item.href}
                  className="group flex flex-col gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  <span className="relative block aspect-[4/5] overflow-hidden rounded-sm bg-paper-200">
                    <Image
                      src={item.image.src}
                      alt={item.image.alt}
                      fill
                      sizes="(min-width: 1024px) 25vw, 50vw"
                      className="object-cover transition-transform group-hover:scale-105"
                    />
                  </span>
                  <span className="flex flex-col">
                    <span className="text-sm text-ink-900">{item.name}</span>
                    <span className="text-xs text-ink-500">{formatPrice(item.price)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <Modal
        open={shareOpen}
        onOpenChange={setShareOpen}
        title="Share this product"
        description="Send to a friend or post on social."
        size="md"
      >
        {socialShare ? (
          <div className="flex flex-col gap-4">
            <div className="flex items-center gap-2 rounded-sm border border-stone-300 bg-paper-50 px-3 py-2">
              <input
                readOnly
                value={socialShare.url}
                aria-label="Share link"
                className="flex-1 truncate bg-transparent text-sm text-ink-900 focus:outline-none"
                onFocus={e => e.currentTarget.select()}
              />
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleCopy}
                leftIcon={copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                data-testid="copy-share-link"
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {socialShare.enabledChannels.map(channel => (
                <a
                  key={channel}
                  href="#"
                  className="inline-flex h-9 items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  {channel.charAt(0).toUpperCase() + channel.slice(1)}
                </a>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </article>
  )
}

export function createProductSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

export type { CompleteProductProps } from './product-types'
