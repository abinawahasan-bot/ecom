'use client'

import { useId, useState, useEffect, useRef, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ChevronRight, Grid3x3, List, X, ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { BrowseCategory } from './browse-types'

export interface CategoryCardProps {
  category: BrowseCategory
  variant?: 'grid' | 'list' | 'compact' | 'feature'
  onSelect?: (category: BrowseCategory) => void
  className?: string
}

export function CategoryCard({ category, variant = 'grid', onSelect, className }: CategoryCardProps): React.ReactElement {
  const hasChildren = category.children && category.children.length > 0
  const isFeature = variant === 'feature'
  const isCompact = variant === 'compact'
  const isList = variant === 'list'

  if (isFeature && category.heroImage) {
    return (
      <Link
        href={category.href}
        {...(onSelect ? { onClick: () => onSelect(category) } : {})}
        aria-label={`Shop ${category.label}`}
        className={cn(
          'group relative flex h-80 w-full flex-col justify-end overflow-hidden rounded-sm bg-paper-200 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={category.heroImage.src}
          alt={category.heroImage.alt}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/70 via-ink-900/30 to-transparent" aria-hidden="true" />
        <div className="relative flex flex-col gap-2 p-6 text-paper-50">
          <p className="text-2xs font-semibold uppercase tracking-widest text-paper-200">
            {category.productCount ?? 0} pieces
          </p>
          <h3 className="font-serif text-2xl">{category.label}</h3>
          {category.description ? (
            <p className="max-w-md text-sm text-paper-200">{category.description}</p>
          ) : null}
          <div className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
            Shop the category
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </div>
        </div>
      </Link>
    )
  }

  if (isList) {
    return (
      <div className={cn('group flex items-center gap-4 border-b border-stone-200 py-4', className)}>
        {category.thumbnail ? (
          <Link href={category.href} aria-hidden="true" tabIndex={-1} className="flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={category.thumbnail.src}
              alt=""
              className="h-20 w-20 rounded-sm object-cover"
            />
          </Link>
        ) : null}
        <div className="flex flex-1 flex-col">
          <Link
            href={category.href}
            {...(onSelect ? { onClick: () => onSelect(category) } : {})}
            className="text-base font-medium text-ink-900 hover:underline focus:outline-none focus-visible:underline"
          >
            {category.label}
          </Link>
          {category.description ? (
            <p className="text-sm text-ink-500">{category.description}</p>
          ) : null}
          {hasChildren ? (
            <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1" role="list">
              {category.children!.map(child => (
                <li key={child.id}>
                  <Link
                    href={child.href}
                    className="text-xs text-ink-700 hover:underline focus:outline-none focus-visible:underline"
                  >
                    {child.label}
                  </Link>
                </li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-2xs text-ink-500">
          {category.productCount !== undefined ? <span>{category.productCount} items</span> : null}
          <Link
            href={category.href}
            aria-label={`Browse ${category.label}`}
            className="text-ink-700 hover:text-ink-900 focus:outline-none focus-visible:underline"
          >
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    )
  }

  if (isCompact) {
    return (
      <Link
        href={category.href}
        {...(onSelect ? { onClick: () => onSelect(category) } : {})}
        className={cn(
          'group flex items-center justify-between gap-2 rounded-sm border border-stone-200 bg-paper-50 px-3 py-2.5 text-sm text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
          className,
        )}
      >
        <span className="font-medium">{category.label}</span>
        <span className="flex items-center gap-2 text-2xs text-ink-500">
          {category.productCount !== undefined ? <span>{category.productCount}</span> : null}
          <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
        </span>
      </Link>
    )
  }

  return (
    <article
      className={cn('group flex flex-col', className)}
      aria-labelledby={`cat-${category.id}-label`}
    >
      <Link
        href={category.href}
        {...(onSelect ? { onClick: () => onSelect(category) } : {})}
        className="relative block aspect-[4/5] overflow-hidden rounded-sm bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
      >
        {category.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={category.thumbnail.src}
            alt={category.thumbnail.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-ink-400">
            No image
          </div>
        )}
        {category.featured ? (
          <span className="absolute left-3 top-3 rounded-sm bg-ink-900 px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-paper-50">
            Featured
          </span>
        ) : null}
      </Link>
      <div className="mt-3 flex flex-col gap-1">
        <Link
          href={category.href}
          id={`cat-${category.id}-label`}
          className="text-sm font-medium text-ink-900 hover:underline focus:outline-none focus-visible:underline"
        >
          {category.label}
        </Link>
        <div className="flex items-center justify-between text-xs text-ink-500">
          {category.productCount !== undefined ? <span>{category.productCount} items</span> : null}
          {hasChildren ? (
            <span className="flex items-center gap-1 text-2xs uppercase tracking-wider text-ink-700">
              {category.children!.length} subcategories
            </span>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export interface CategoryGridProps {
  categories: BrowseCategory[]
  variant?: 'grid' | 'compact' | 'list'
  columns?: 2 | 3 | 4
  emptyLabel?: string
  className?: string
  onSelect?: (category: BrowseCategory) => void
  heading?: string
  headingId?: string
}

const COL_CLASS: Record<NonNullable<CategoryGridProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

export function CategoryGrid({
  categories,
  variant = 'grid',
  columns = 3,
  emptyLabel = 'No categories found',
  className,
  onSelect,
  heading,
  headingId,
}: CategoryGridProps): React.ReactElement {
  if (categories.length === 0) {
    return (
      <div className={cn('rounded-sm border border-stone-200 bg-paper-50 p-8 text-center text-sm text-ink-500', className)}>
        {emptyLabel}
      </div>
    )
  }
  return (
    <section aria-labelledby={headingId}>
      {heading ? (
        <h2 id={headingId} className="mb-6 font-serif text-2xl text-ink-900">
          {heading}
        </h2>
      ) : null}
      {variant === 'list' ? (
        <ul role="list" className={cn('flex flex-col divide-stone-200', className)}>
          {categories.map(c => (
            <li key={c.id}>
              <CategoryCard category={c} variant="list" {...(onSelect ? { onSelect } : {})} />
            </li>
          ))}
        </ul>
      ) : (
        <ul role="list" className={cn('grid gap-6', COL_CLASS[columns], className)}>
          {categories.map(c => (
            <li key={c.id}>
              <CategoryCard
                category={c}
                {...(variant === 'compact' ? { variant: 'compact' } : { variant: 'grid' })}
                {...(onSelect ? { onSelect } : {})}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export interface CategoryHeaderProps {
  category: BrowseCategory
  breadcrumbs?: { label: string; href?: string }[]
  className?: string
}

export function CategoryHeader({ category, breadcrumbs, className }: CategoryHeaderProps): React.ReactElement {
  return (
    <header
      className={cn('relative overflow-hidden bg-paper-200', className)}
      aria-labelledby="cat-header-title"
    >
      {category.heroImage ? (
        <div className="absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={category.heroImage.src} alt="" className="h-full w-full object-cover opacity-30" />
        </div>
      ) : null}
      <div className="relative mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {breadcrumbs && breadcrumbs.length > 0 ? (
          <nav aria-label="Breadcrumb" className="mb-4 text-2xs uppercase tracking-widest text-ink-700">
            <ol className="flex flex-wrap items-center gap-1.5">
              {breadcrumbs.map((crumb, i) => {
                const isLast = i === breadcrumbs.length - 1
                return (
                  <li key={i} className="flex items-center gap-1.5">
                    {crumb.href && !isLast ? (
                      <Link href={crumb.href} className="hover:underline focus:outline-none focus-visible:underline">
                        {crumb.label}
                      </Link>
                    ) : (
                      <span aria-current={isLast ? 'page' : undefined}>{crumb.label}</span>
                    )}
                    {!isLast ? <ChevronRight className="h-3 w-3" aria-hidden="true" /> : null}
                  </li>
                )
              })}
            </ol>
          </nav>
        ) : null}
        <p className="text-2xs font-semibold uppercase tracking-widest text-ink-700">
          {category.productCount ?? 0} pieces
        </p>
        <h1 id="cat-header-title" className="mt-2 font-serif text-4xl text-ink-900 sm:text-5xl">
          {category.label}
        </h1>
        {category.description ? (
          <p className="mt-3 max-w-2xl text-base text-ink-700">{category.description}</p>
        ) : null}
        {category.metadata && category.metadata.length > 0 ? (
          <dl className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {category.metadata.map(m => (
              <div key={m.label} className="flex flex-col">
                <dt className="text-2xs font-semibold uppercase tracking-widest text-ink-500">{m.label}</dt>
                <dd className="text-sm text-ink-900">{m.value}</dd>
              </div>
            ))}
          </dl>
        ) : null}
      </div>
    </header>
  )
}

export interface CategoryMegaMenuProps {
  categories: BrowseCategory[]
  label?: string
  className?: string
  onSelect?: (category: BrowseCategory) => void
}

export function CategoryMegaMenu({ categories, label = 'Shop', className, onSelect }: CategoryMegaMenuProps): React.ReactElement {
  const reactId = useId()
  const menuId = `megamenu-${reactId}`
  const triggerId = `megamenu-trigger-${reactId}`
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const containerRef = useRef<HTMLDivElement>(null)
  const itemRefs = useRef<Array<HTMLAnchorElement | HTMLButtonElement | null>>([])

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (!containerRef.current) return
      if (!containerRef.current.contains(e.target as Node)) setOpen(false)
    }
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (open && activeIndex >= 0) {
      const el = itemRefs.current[activeIndex]
      el?.focus()
    }
  }, [activeIndex, open])

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
      setActiveIndex(0)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
      setActiveIndex(categories.length - 1)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  const handleItemKeyDown = (e: KeyboardEvent<HTMLAnchorElement | HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActiveIndex((index + 1) % categories.length)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActiveIndex((index - 1 + categories.length) % categories.length)
    } else if (e.key === 'Escape') {
      setOpen(false)
    }
  }

  return (
    <div ref={containerRef} className={cn('relative inline-block', className)}>
      <button
        type="button"
        id={triggerId}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        onClick={() => setOpen(o => !o)}
        onKeyDown={handleKeyDown}
        className="inline-flex items-center gap-1.5 rounded-sm px-2 py-1.5 text-sm font-medium text-ink-900 transition-colors hover:bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
      >
        <Grid3x3 className="h-4 w-4" aria-hidden="true" />
        {label}
        <ChevronDown className={cn('h-3 w-3 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
      </button>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-labelledby={triggerId}
          className="absolute left-0 top-full z-40 mt-1 flex w-[640px] max-w-[90vw] flex-col gap-6 rounded-sm border border-stone-200 bg-paper-50 p-6 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-500">Browse by category</h3>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Close menu"
              className="rounded-sm p-1 text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
          <ul role="none" className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {categories.map((cat, i) => (
              <li key={cat.id} role="none">
                <Link
                  href={cat.href}
                  role="menuitem"
                  ref={el => {
                    itemRefs.current[i] = el
                  }}
                  {...(onSelect ? { onClick: () => onSelect(cat) } : {})}
                  onKeyDown={e => handleItemKeyDown(e, i)}
                  tabIndex={open ? 0 : -1}
                  className="group flex items-start gap-3 rounded-sm p-2 transition-colors hover:bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  {cat.thumbnail ? (
                    <span aria-hidden="true" className="flex h-12 w-12 flex-shrink-0 overflow-hidden rounded-sm bg-paper-200">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={cat.thumbnail.src} alt="" className="h-full w-full object-cover" />
                    </span>
                  ) : null}
                  <span className="flex flex-1 flex-col">
                    <span className="text-sm font-medium text-ink-900">{cat.label}</span>
                    {cat.productCount !== undefined ? (
                      <span className="text-xs text-ink-500">{cat.productCount} items</span>
                    ) : null}
                  </span>
                  <ChevronRight className="mt-1 h-3.5 w-3.5 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export interface CategoryBrowserProps {
  categories: BrowseCategory[]
  variant?: 'grid' | 'compact' | 'list' | 'mega' | 'header'
  columns?: 2 | 3 | 4
  showViewToggle?: boolean
  showFeaturedFirst?: boolean
  heading?: string
  emptyLabel?: string
  onSelect?: (category: BrowseCategory) => void
  className?: string
}

export function CategoryBrowser({
  categories,
  variant = 'grid',
  columns = 3,
  showViewToggle = false,
  showFeaturedFirst = false,
  heading,
  emptyLabel,
  onSelect,
  className,
}: CategoryBrowserProps): React.ReactElement {
  const reactId = useId()
  const [view, setView] = useState<'grid' | 'list' | 'compact'>('grid')
  const ordered = showFeaturedFirst
    ? [...categories].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    : categories
  if (variant === 'mega') {
    return <CategoryMegaMenu categories={categories} {...(onSelect ? { onSelect } : {})} {...(className ? { className } : {})} />
  }
  const effectiveVariant = view === 'list' ? 'list' : view === 'compact' ? 'compact' : variant === 'list' ? 'list' : 'grid'
  return (
    <section aria-labelledby={heading ? `cb-${reactId}` : undefined} className={className}>
      {heading ? (
        <div className="mb-6 flex items-end justify-between gap-4">
          <h2 id={`cb-${reactId}`} className="font-serif text-2xl text-ink-900">
            {heading}
          </h2>
          {showViewToggle ? (
            <div role="group" aria-label="View mode" className="inline-flex rounded-sm border border-stone-300">
              <button
                type="button"
                onClick={() => setView('grid')}
                aria-pressed={effectiveVariant === 'grid'}
                aria-label="Grid view"
                className={cn(
                  'inline-flex h-9 w-9 items-center justify-center transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  effectiveVariant === 'grid' ? 'bg-ink-900 text-paper-100' : 'text-ink-700 hover:bg-paper-200',
                )}
              >
                <Grid3x3 className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setView('list')}
                aria-pressed={effectiveVariant === 'list'}
                aria-label="List view"
                className={cn(
                  'inline-flex h-9 w-9 items-center justify-center border-l border-stone-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  effectiveVariant === 'list' ? 'bg-ink-900 text-paper-100' : 'text-ink-700 hover:bg-paper-200',
                )}
              >
                <List className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => setView('compact')}
                aria-pressed={effectiveVariant === 'compact'}
                aria-label="Compact view"
                className={cn(
                  'inline-flex h-9 w-9 items-center justify-center border-l border-stone-300 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  effectiveVariant === 'compact' ? 'bg-ink-900 text-paper-100' : 'text-ink-700 hover:bg-paper-200',
                )}
              >
                <RowsIcon className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          ) : null}
        </div>
      ) : null}
      <CategoryGrid
        categories={ordered}
        variant={effectiveVariant}
        columns={columns}
        {...(emptyLabel ? { emptyLabel } : {})}
        {...(onSelect ? { onSelect } : {})}
        headingId={`cb-${reactId}`}
      />
    </section>
  )
}

function RowsIcon({ className }: { className?: string }): React.ReactElement {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <line x1="3" y1="6" x2="21" y2="6" />
      <line x1="3" y1="12" x2="21" y2="12" />
      <line x1="3" y1="18" x2="21" y2="18" />
    </svg>
  )
}

export interface CategoryListItemProps {
  category: BrowseCategory
  isActive?: boolean
  isExpanded?: boolean
  level?: 0 | 1 | 2
  onClick?: (category: BrowseCategory) => void
  onToggle?: (category: BrowseCategory) => void
  className?: string
}

export function CategoryListItem({
  category,
  isActive = false,
  isExpanded = false,
  level = 0,
  onClick,
  onToggle,
  className,
}: CategoryListItemProps): React.ReactElement {
  const hasChildren = !!category.children && category.children.length > 0
  const reactId = useId()
  const labelId = `cli-${reactId}`
  return (
    <div className={cn('flex flex-col', className)} role="treeitem" aria-expanded={hasChildren ? isExpanded : undefined} aria-selected={isActive} aria-level={level + 1}>
      <div className={cn('flex items-center gap-1', level > 0 && 'pl-4')}>
        {hasChildren ? (
          <button
            type="button"
            onClick={() => onToggle?.(category)}
            aria-controls={labelId}
            aria-expanded={isExpanded}
            aria-label={isExpanded ? `Collapse ${category.label}` : `Expand ${category.label}`}
            className="flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-sm text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <ChevronRight className={cn('h-3.5 w-3.5 transition-transform', isExpanded ? 'rotate-90' : '')} aria-hidden="true" />
          </button>
        ) : null}
        <button
          type="button"
          onClick={() => onClick?.(category)}
          aria-current={isActive ? 'page' : undefined}
          className={cn(
            'flex flex-1 items-center justify-between gap-2 rounded-sm px-2 py-1.5 text-left text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
            isActive ? 'bg-ink-900 text-paper-100' : 'text-ink-900 hover:bg-paper-200',
          )}
        >
          <span className="flex-1">{category.label}</span>
          {category.productCount !== undefined ? (
            <span className={cn('text-2xs', isActive ? 'text-paper-200' : 'text-ink-500')}>
              {category.productCount}
            </span>
          ) : null}
        </button>
      </div>
      {hasChildren && isExpanded ? (
        <ul role="group" id={labelId} className="mt-1 flex flex-col">
          {category.children!.map(child => (
            <li key={child.id} role="none">
          <CategoryListItem
            category={child}
            level={(level + 1) as 0 | 1 | 2}
            isActive={isActive}
            {...(onClick ? { onClick } : {})}
            {...(onToggle ? { onToggle } : {})}
          />
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  )
}

export interface CategoryTreeProps {
  categories: BrowseCategory[]
  activeId?: string
  defaultExpandedIds?: string[]
  className?: string
  onSelect?: (category: BrowseCategory) => void
}

export function CategoryTree({
  categories,
  activeId,
  defaultExpandedIds = [],
  className,
  onSelect,
}: CategoryTreeProps): React.ReactElement {
  const [expanded, setExpanded] = useState<Set<string>>(new Set(defaultExpandedIds))
  const reactId = useId()
  return (
    <ul role="tree" aria-labelledby={`tree-${reactId}`} className={cn('flex flex-col gap-1', className)}>
      <span id={`tree-${reactId}`} className="sr-only">Category tree</span>
      {categories.map(cat => (
        <li key={cat.id} role="none">
          <CategoryListItem
            category={cat}
            isActive={cat.id === activeId}
            isExpanded={expanded.has(cat.id)}
            {...(onSelect ? { onClick: onSelect } : {})}
            onToggle={c => {
              setExpanded(prev => {
                const next = new Set(prev)
                if (next.has(c.id)) next.delete(c.id)
                else next.add(c.id)
                return next
              })
            }}
          />
        </li>
      ))}
    </ul>
  )
}
