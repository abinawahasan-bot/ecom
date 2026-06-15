'use client'

import { useEffect, useMemo, useState, type ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import {
  SlidersHorizontal,
  X as XIcon,
  ChevronDown,
  ArrowDownUp,
  LayoutGrid,
  Rows3,
  ChevronLeft,
  ChevronRight,
  Star,
} from 'lucide-react'
import { ProductCard, type ProductCardProps } from '@/components/ui/product-card'
import { cn } from '@/lib/utils'

export interface ProductListingItem
  extends Pick<
    ProductCardProps,
    | 'id'
    | 'title'
    | 'subtitle'
    | 'price'
    | 'compareAtPrice'
    | 'images'
    | 'rating'
    | 'colors'
    | 'inWishlist'
  > {
  href: string
  slug?: string
  imageAspect?: ProductCardProps['imageAspect']
  badge?: ReactNode
  outOfStock?: boolean
  categoryTags?: string[]
  isNew?: boolean
  isBestseller?: boolean
  createdAt?: string
  popularityRank?: number
}

export interface ProductListingFilter {
  id: string
  label: string
  type: 'checkbox' | 'radio' | 'range' | 'color' | 'swatch'
  options?: { label: string; value: string; count?: number; swatch?: string; inStock?: boolean }[]
  rangeMin?: number
  rangeMax?: number
  rangeStep?: number
  unit?: string
  defaultValue?: string[] | [number, number] | string
}

export interface ProductListingSortOption {
  id: string
  label: string
  value: string
}

export interface ProductListingPagination {
  page: number
  pageSize: number
  totalItems: number
  totalPages: number
}

export interface ProductListingProps {
  items: ProductListingItem[]
  filters?: ProductListingFilter[]
  sortOptions?: ProductListingSortOption[]
  initialSort?: string
  onSortChange?: (sortId: string) => void
  pagination?: ProductListingPagination
  onPageChange?: (page: number) => void
  columns?: 2 | 3 | 4
  viewMode?: 'grid' | 'list'
  onViewModeChange?: (mode: 'grid' | 'list') => void
  showFilters?: boolean
  onFilterChange?: (filterId: string, value: string | string[] | [number, number] | null) => void
  activeFilterValues?: Record<string, string | string[] | [number, number]>
  onClearAll?: () => void
  onQuickAdd?: (itemId: string) => void
  onToggleWishlist?: (itemId: string) => void
  resultCountLabel?: string
  emptyState?: ReactNode
  className?: string
  showCategoryTags?: boolean
  pageSizeOptions?: number[]
  onPageSizeChange?: (size: number) => void
  defaultViewMode?: 'grid' | 'list'
}

function filterItems(
  items: ProductListingItem[],
  filters: ProductListingFilter[],
  activeValues: Record<string, string | string[] | [number, number]>,
): ProductListingItem[] {
  return items.filter(item => {
    for (const f of filters) {
      const value = activeValues[f.id]
      if (value === undefined || value === null) continue
      if (f.id === 'price' && Array.isArray(value)) {
        const [min, max] = value as [number, number]
        if (item.price.amount < min || item.price.amount > max) return false
        continue
      }
      if (f.id === 'categoryTags' && Array.isArray(value)) {
        const wanted = value as string[]
        if (wanted.length > 0) {
          const tags = item.categoryTags ?? []
          if (!wanted.some(t => tags.includes(t))) return false
        }
        continue
      }
      if (Array.isArray(value) && (value as string[]).length === 0) continue
      if (f.id === 'inStock' && value === 'inStock' && item.outOfStock) return false
      if (f.id === 'isNew' && value === 'isNew' && !item.isNew) return false
      if (f.id === 'isBestseller' && value === 'isBestseller' && !item.isBestseller) return false
    }
    return true
  })
}

function sortItems(
  items: ProductListingItem[],
  sortId: string,
): ProductListingItem[] {
  const next = [...items]
  switch (sortId) {
    case 'price-asc':
      next.sort((a, b) => a.price.amount - b.price.amount)
      break
    case 'price-desc':
      next.sort((a, b) => b.price.amount - a.price.amount)
      break
    case 'rating-desc':
      next.sort((a, b) => (b.rating?.value ?? 0) - (a.rating?.value ?? 0))
      break
    case 'newest':
      next.sort((a, b) => {
        const ad = a.createdAt ? new Date(a.createdAt).getTime() : 0
        const bd = b.createdAt ? new Date(b.createdAt).getTime() : 0
        return bd - ad
      })
      break
    case 'popularity':
      next.sort((a, b) => (a.popularityRank ?? 99) - (b.popularityRank ?? 99))
      break
    case 'title-asc':
      next.sort((a, b) => a.title.localeCompare(b.title))
      break
    default:
      break
  }
  return next
}

const COLS: Record<NonNullable<ProductListingProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

function FilterSection({ filter, value, onChange }: {
  filter: ProductListingFilter
  value: string | string[] | [number, number] | undefined
  onChange: (next: string | string[] | [number, number] | null) => void
}): React.ReactElement {
  const [open, setOpen] = useState(true)
  if (filter.type === 'range') {
    const range = (Array.isArray(value) && value.length === 2 ? value : [filter.rangeMin ?? 0, filter.rangeMax ?? 100]) as [number, number]
    return (
      <fieldset className="border-b border-stone-200 py-4" aria-label={filter.label}>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          className="flex w-full items-center justify-between text-left text-2xs font-medium uppercase tracking-wider text-ink-700 focus:outline-none focus-visible:underline"
        >
          {filter.label}
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
        </button>
        {open ? (
          <div className="mt-3 flex flex-col gap-3">
            <div className="flex items-baseline justify-between text-xs text-ink-500">
              <span>{range[0]} {filter.unit}</span>
              <span>{range[1]} {filter.unit}</span>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-2xs uppercase tracking-wider text-ink-500">Min</label>
              <input
                type="range"
                min={filter.rangeMin ?? 0}
                max={filter.rangeMax ?? 100}
                step={filter.rangeStep ?? 1}
                value={range[0]}
                onChange={e => onChange([Number(e.target.value), range[1]])}
                aria-label={`Minimum ${filter.label}`}
                className="w-full accent-ink-900"
              />
              <label className="text-2xs uppercase tracking-wider text-ink-500">Max</label>
              <input
                type="range"
                min={filter.rangeMin ?? 0}
                max={filter.rangeMax ?? 100}
                step={filter.rangeStep ?? 1}
                value={range[1]}
                onChange={e => onChange([range[0], Number(e.target.value)])}
                aria-label={`Maximum ${filter.label}`}
                className="w-full accent-ink-900"
              />
            </div>
          </div>
        ) : null}
      </fieldset>
    )
  }
  const currentValues = (Array.isArray(value) ? value : value !== undefined ? [value] : []) as string[]
  return (
    <fieldset className="border-b border-stone-200 py-4" aria-label={filter.label}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        className="flex w-full items-center justify-between text-left text-2xs font-medium uppercase tracking-wider text-ink-700 focus:outline-none focus-visible:underline"
      >
        {filter.label}
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
      </button>
      {open ? (
        <ul className="mt-3 flex flex-col gap-2">
          {(filter.options ?? []).map(opt => {
            const checked = currentValues.includes(opt.value)
            const inputId = `filter-${filter.id}-${opt.value}`
            return (
              <li key={opt.value} className="flex items-center gap-2">
                <input
                  id={inputId}
                  type={filter.type === 'radio' ? 'radio' : 'checkbox'}
                  name={`filter-${filter.id}`}
                  checked={checked}
                  onChange={() => {
                    if (filter.type === 'radio') {
                      onChange(checked ? null : opt.value)
                    } else {
                      const next = checked
                        ? currentValues.filter(v => v !== opt.value)
                        : [...currentValues, opt.value]
                      onChange(next.length > 0 ? next : null)
                    }
                  }}
                  className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-2 focus:ring-ink-900"
                />
                {filter.type === 'color' || filter.type === 'swatch' ? (
                  <span
                    aria-hidden="true"
                    className="inline-block h-4 w-4 rounded-full border border-stone-300"
                    style={{ backgroundColor: opt.swatch ?? opt.value }}
                  />
                ) : null}
                <label
                  htmlFor={inputId}
                  className={cn(
                    'flex flex-1 cursor-pointer items-center justify-between text-sm text-ink-700',
                    opt.inStock === false ? 'text-ink-500 line-through' : '',
                  )}
                >
                  <span>{opt.label}</span>
                  {typeof opt.count === 'number' ? (
                    <span className="ml-2 text-2xs text-ink-500">{opt.count}</span>
                  ) : null}
                </label>
              </li>
            )
          })}
        </ul>
      ) : null}
    </fieldset>
  )
}

function MobileFilterDrawer({
  open,
  onOpenChange,
  filters,
  activeValues,
  onChange,
  onClear,
  children,
}: {
  open: boolean
  onOpenChange: (v: boolean) => void
  filters: ProductListingFilter[]
  activeValues: Record<string, string | string[] | [number, number]>
  onChange: (id: string, value: string | string[] | [number, number] | null) => void
  onClear: () => void
  children?: ReactNode
}): React.ReactElement {
  useEffect(() => {
    if (!open) return
    const original = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = original
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onOpenChange])

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Filters"
      hidden={!open}
      className="fixed inset-0 z-50 flex"
    >
      <button
        type="button"
        aria-label="Close filters"
        onClick={() => onOpenChange(false)}
        className="flex-1 bg-ink-900/40"
      />
      <aside className="flex h-full w-full max-w-md flex-col bg-paper-50 shadow-xl">
        <header className="flex items-center justify-between border-b border-stone-200 px-4 py-3">
          <h2 className="font-serif text-lg text-ink-900">Filters</h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            aria-label="Close filters"
            className="rounded-sm p-1 text-ink-700 hover:bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <XIcon className="h-4 w-4" aria-hidden="true" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto px-4">
          {filters.map(f => (
            <FilterSection
              key={f.id}
              filter={f}
              value={activeValues[f.id]}
              onChange={v => onChange(f.id, v)}
            />
          ))}
        </div>
        <footer className="flex items-center gap-2 border-t border-stone-200 p-4">
          <button
            type="button"
            onClick={onClear}
            className="flex-1 rounded-sm border border-stone-300 bg-paper-50 px-4 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            Clear
          </button>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="flex-1 rounded-sm bg-ink-900 px-4 py-2.5 text-sm font-medium text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            Apply
          </button>
        </footer>
        {children}
      </aside>
    </div>
  )
}

export function ProductListing({
  items,
  filters = [],
  sortOptions = [],
  initialSort,
  onSortChange,
  pagination,
  onPageChange,
  columns = 4,
  viewMode: viewModeProp,
  onViewModeChange,
  showFilters = true,
  onFilterChange,
  activeFilterValues,
  onClearAll,
  onQuickAdd,
  onToggleWishlist,
  resultCountLabel,
  emptyState,
  className,
  pageSizeOptions,
  onPageSizeChange,
  defaultViewMode = 'grid',
}: ProductListingProps): React.ReactElement {
  const [internalSort, setInternalSort] = useState(initialSort ?? sortOptions[0]?.value ?? '')
  const [internalView, setInternalView] = useState<'grid' | 'list'>(defaultViewMode)
  const [internalActive, setInternalActive] = useState<Record<string, string | string[] | [number, number]>>(() => {
    const map: Record<string, string | string[] | [number, number]> = {}
    for (const f of filters) {
      if (f.defaultValue !== undefined) {
        map[f.id] = f.defaultValue
      }
    }
    return map
  })
  const [mobileOpen, setMobileOpen] = useState(false)

  const viewMode = viewModeProp ?? internalView
  const activeValues = activeFilterValues ?? internalActive
  const sortId = initialSort ?? internalSort

  const updateActive = (id: string, value: string | string[] | [number, number] | null) => {
    if (onFilterChange) {
      onFilterChange(id, value)
    } else {
      setInternalActive(prev => {
        const next = { ...prev }
        if (value === null) {
          delete next[id]
        } else {
          next[id] = value
        }
        return next
      })
    }
  }

  const clearAll = () => {
    if (onClearAll) onClearAll()
    else setInternalActive({})
  }

  const filteredItems = useMemo(() => filterItems(items, filters, activeValues), [items, filters, activeValues])
  const sortedItems = useMemo(() => sortItems(filteredItems, sortId), [filteredItems, sortId])

  const pageSize = pagination?.pageSize ?? sortedItems.length
  const totalPages = pagination?.totalPages ?? Math.max(1, Math.ceil(sortedItems.length / pageSize))
  const currentPage = pagination?.page ?? 1
  const paginatedItems = pagination
    ? sortedItems.slice((currentPage - 1) * pageSize, currentPage * pageSize)
    : sortedItems

  const activeFilterChips = useMemo(() => {
    const chips: { id: string; label: string; value: string | string[] | [number, number] }[] = []
    for (const f of filters) {
      const v = activeValues[f.id]
      if (v === undefined || v === null) continue
      if (Array.isArray(v) && v.length === 0) continue
      chips.push({ id: f.id, label: f.label, value: v })
    }
    return chips
  }, [filters, activeValues])

  const totalLabel = resultCountLabel ?? `${sortedItems.length} ${sortedItems.length === 1 ? 'product' : 'products'}`

  return (
    <section
      data-testid="product-listing"
      aria-label="Product listing"
      className={cn('flex w-full flex-col gap-6', className)}
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-stone-200 pb-3">
        <div className="flex items-center gap-2">
          {showFilters ? (
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-controls="mobile-filter-drawer"
              aria-expanded={mobileOpen}
              className="inline-flex items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-3 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 lg:hidden"
              data-testid="mobile-filter-toggle"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              Filters
              {activeFilterChips.length > 0 ? (
                <span className="ml-1 inline-flex h-4 min-w-[1rem] items-center justify-center rounded-full bg-ink-900 px-1 text-2xs font-medium text-paper-50">
                  {activeFilterChips.length}
                </span>
              ) : null}
            </button>
          ) : null}
          <p className="text-sm text-ink-700" data-testid="result-count">{totalLabel}</p>
        </div>
        <div className="flex items-center gap-2">
          {sortOptions.length > 0 ? (
            <label className="inline-flex items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-2 py-1.5 text-xs text-ink-700">
              <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Sort by</span>
              <select
                value={sortId}
                onChange={e => {
                  setInternalSort(e.target.value)
                  onSortChange?.(e.target.value)
                }}
                className="border-0 bg-transparent text-xs text-ink-900 focus:outline-none"
                data-testid="sort-select"
              >
                {sortOptions.map(o => (
                  <option key={o.id} value={o.value}>{o.label}</option>
                ))}
              </select>
            </label>
          ) : null}
          {pageSizeOptions && onPageSizeChange ? (
            <label className="inline-flex items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-2 py-1.5 text-xs text-ink-700">
              <span className="sr-only">Items per page</span>
              <select
                value={pageSize}
                onChange={e => onPageSizeChange(Number(e.target.value))}
                className="border-0 bg-transparent text-xs text-ink-900 focus:outline-none"
                data-testid="page-size-select"
              >
                {pageSizeOptions.map(n => (
                  <option key={n} value={n}>{n} per page</option>
                ))}
              </select>
            </label>
          ) : null}
          {onViewModeChange ? (
            <div role="group" aria-label="View mode" className="inline-flex items-center rounded-sm border border-stone-300">
              <button
                type="button"
                onClick={() => {
                  setInternalView('grid')
                  onViewModeChange('grid')
                }}
                aria-pressed={viewMode === 'grid'}
                aria-label="Grid view"
                className={cn(
                  'flex h-8 w-8 items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  viewMode === 'grid' ? 'bg-ink-900 text-paper-50' : 'text-ink-700 hover:bg-paper-200',
                )}
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setInternalView('list')
                  onViewModeChange('list')
                }}
                aria-pressed={viewMode === 'list'}
                aria-label="List view"
                className={cn(
                  'flex h-8 w-8 items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  viewMode === 'list' ? 'bg-ink-900 text-paper-50' : 'text-ink-700 hover:bg-paper-200',
                )}
              >
                <Rows3 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      </header>

      {activeFilterChips.length > 0 ? (
        <ul aria-label="Active filters" className="flex flex-wrap items-center gap-2" data-testid="active-filters">
          {activeFilterChips.map(chip => {
            const v = chip.value
            let label = String(v)
            if (Array.isArray(v)) {
              const f = filters.find(ff => ff.id === chip.id)
              if (f && f.type === 'range' && v.length === 2) {
                label = `${v[0]}–${v[1]} ${f.unit ?? ''}`.trim()
              } else if (Array.isArray(v)) {
                const f = filters.find(ff => ff.id === chip.id)
                label = (v as string[]).map(val => f?.options?.find(o => o.value === val)?.label ?? val).join(', ')
              }
            }
            return (
              <li key={chip.id}>
                <button
                  type="button"
                  onClick={() => updateActive(chip.id, null)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-stone-300 bg-paper-50 px-3 py-1 text-xs text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  aria-label={`Remove ${chip.label} filter: ${label}`}
                >
                  <span className="text-2xs uppercase tracking-wider text-ink-500">{chip.label}:</span>
                  <span>{label}</span>
                  <XIcon className="h-3 w-3" aria-hidden="true" />
                </button>
              </li>
            )
          })}
          <li>
            <button
              type="button"
              onClick={clearAll}
              className="text-xs text-ink-700 underline-offset-4 hover:underline focus:outline-none focus-visible:underline"
            >
              Clear all
            </button>
          </li>
        </ul>
      ) : null}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-[240px_1fr]">
        {showFilters && filters.length > 0 ? (
          <aside
            id="mobile-filter-drawer"
            aria-label="Filters"
            className="hidden lg:block"
          >
            <div className="sticky top-4 flex flex-col">
              <h2 className="mb-2 text-2xs font-medium uppercase tracking-wider text-ink-500">Filter by</h2>
              {filters.map(f => (
                <FilterSection
                  key={f.id}
                  filter={f}
                  value={activeValues[f.id]}
                  onChange={v => updateActive(f.id, v)}
                />
              ))}
            </div>
          </aside>
        ) : null}
        <div>
          {sortedItems.length === 0 ? (
            <div className="flex flex-col items-center gap-2 rounded-sm border border-dashed border-stone-300 bg-paper-50 p-12 text-center">
              <p className="text-sm text-ink-700">
                {emptyState ?? 'No products match the selected filters.'}
              </p>
              {activeFilterChips.length > 0 ? (
                <button
                  type="button"
                  onClick={clearAll}
                  className="mt-2 rounded-sm border border-stone-300 bg-paper-50 px-4 py-2 text-xs font-medium text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  Clear all filters
                </button>
              ) : null}
            </div>
          ) : viewMode === 'grid' ? (
            <ul
              role="list"
              data-testid="product-listing-grid"
              className={cn('grid gap-x-4 gap-y-8 sm:gap-y-10', COLS[columns])}
            >
              {paginatedItems.map(item => (
                <li key={item.id} className="flex flex-col">
                  <ProductCard
                    id={item.id}
                    href={item.href}
                    title={item.title}
                    {...(item.subtitle !== undefined ? { subtitle: item.subtitle } : {})}
                    {...(item.slug !== undefined ? { slug: item.slug } : {})}
                    price={item.price}
                    {...(item.compareAtPrice !== undefined ? { compareAtPrice: item.compareAtPrice } : {})}
                    images={item.images}
                    {...(item.imageAspect !== undefined ? { imageAspect: item.imageAspect } : {})}
                    {...(item.badge !== undefined ? { badge: item.badge } : {})}
                    {...(item.rating !== undefined ? { rating: item.rating } : {})}
                    {...(item.colors !== undefined ? { colors: item.colors } : {})}
                    {...(item.inWishlist !== undefined ? { inWishlist: item.inWishlist } : {})}
                    {...(onQuickAdd ? { onQuickAdd: () => onQuickAdd(item.id) } : {})}
                    {...(onToggleWishlist ? { onToggleWishlist: () => onToggleWishlist(item.id) } : {})}
                    showQuickAdd
                    showWishlist
                    outOfStock={item.outOfStock ?? false}
                    imagePriority={item.popularityRank !== undefined && item.popularityRank <= 4}
                  />
                </li>
              ))}
            </ul>
          ) : (
            <ul role="list" data-testid="product-listing-list" className="flex flex-col divide-y divide-stone-200">
              {paginatedItems.map(item => (
                <li key={item.id}>
                  <Link
                    href={item.href}
                    className="group flex flex-col gap-4 py-6 sm:flex-row sm:gap-6 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                    <div className="relative aspect-[4/5] w-full flex-shrink-0 overflow-hidden rounded-sm bg-paper-200 sm:h-40 sm:w-32">
                      {item.images[0] ? (
                        <Image
                          src={item.images[0].src}
                          alt={item.images[0].alt}
                          fill
                          sizes="(min-width: 640px) 128px, 100vw"
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                      ) : null}
                    </div>
                    <div className="flex flex-1 flex-col gap-2">
                      <header className="flex items-start justify-between gap-3">
                        <h3 className="font-serif text-base text-ink-900">{item.title}</h3>
                        {item.rating ? (
                          <span className="inline-flex items-center gap-1 text-xs text-ink-700">
                            <Star className="h-3.5 w-3.5 fill-ember-600 text-ember-600" aria-hidden="true" />
                            {item.rating.value.toFixed(1)}
                          </span>
                        ) : null}
                      </header>
                      {item.subtitle ? <p className="text-sm text-ink-500">{item.subtitle}</p> : null}
                      <div className="mt-auto flex items-baseline gap-2">
                        <span className="text-sm font-medium text-ink-900">
                          {item.price.formatted ?? new Intl.NumberFormat('en-US', { style: 'currency', currency: item.price.currency }).format(item.price.amount)}
                        </span>
                        {item.compareAtPrice ? (
                          <span className="text-xs text-ink-500 line-through">
                            {item.compareAtPrice.formatted ?? ''}
                          </span>
                        ) : null}
                      </div>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}

          {totalPages > 1 ? (
            <nav aria-label="Pagination" className="mt-10 flex items-center justify-center gap-1" data-testid="pagination">
              <button
                type="button"
                onClick={() => onPageChange?.(Math.max(1, currentPage - 1))}
                disabled={currentPage <= 1}
                aria-label="Previous page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              {Array.from({ length: totalPages }).map((_, idx) => {
                const page = idx + 1
                const isCurrent = page === currentPage
                return (
                  <button
                    key={page}
                    type="button"
                    onClick={() => onPageChange?.(page)}
                    aria-current={isCurrent ? 'page' : undefined}
                    aria-label={`Page ${page}`}
                    className={cn(
                      'inline-flex h-9 min-w-[2.25rem] items-center justify-center rounded-sm border px-2 text-xs font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                      isCurrent
                        ? 'border-ink-900 bg-ink-900 text-paper-50'
                        : 'border-stone-300 bg-paper-50 text-ink-700 hover:border-ink-900',
                    )}
                  >
                    {page}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => onPageChange?.(Math.min(totalPages, currentPage + 1))}
                disabled={currentPage >= totalPages}
                aria-label="Next page"
                className="inline-flex h-9 w-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          ) : null}
        </div>
      </div>

      <MobileFilterDrawer
        open={mobileOpen}
        onOpenChange={setMobileOpen}
        filters={filters}
        activeValues={activeValues}
        onChange={updateActive}
        onClear={clearAll}
      />
    </section>
  )
}

export { filterItems, sortItems }
