'use client'

import { useId, useState, useRef, useEffect, type KeyboardEvent } from 'react'
import Link from 'next/link'
import { ChevronRight, ChevronDown, Calendar, Tag, Sparkles } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { BrowseCollection } from './browse-types'

export interface CollectionCardProps {
  collection: BrowseCollection
  variant?: 'grid' | 'list' | 'feature' | 'compact' | 'wide'
  onSelect?: (collection: BrowseCollection) => void
  className?: string
}

export function CollectionCard({ collection, variant = 'grid', onSelect, className }: CollectionCardProps): React.ReactElement {
  if (variant === 'feature' && collection.heroImage) {
    return (
      <Link
        href={collection.href}
        {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
        aria-label={`Shop ${collection.label}`}
        className={cn(
          'group relative flex min-h-[480px] w-full flex-col justify-end overflow-hidden rounded-sm bg-paper-200 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={collection.heroImage.src}
          alt={collection.heroImage.alt}
          className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-ink-900/80 via-ink-900/30 to-transparent" aria-hidden="true" />
        <div className="relative flex flex-col gap-2 p-8 text-paper-50">
          {collection.season ? (
            <p className="text-2xs font-semibold uppercase tracking-widest text-paper-200">{collection.season}</p>
          ) : null}
          <h3 className="font-serif text-3xl sm:text-4xl">{collection.label}</h3>
          {collection.description ? (
            <p className="max-w-md text-base text-paper-200">{collection.description}</p>
          ) : null}
          {collection.productCount !== undefined ? (
            <p className="mt-2 text-2xs uppercase tracking-widest text-paper-200">
              {collection.productCount} pieces
            </p>
          ) : null}
          <div className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium uppercase tracking-wider">
            Discover the collection
            <ChevronRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </div>
        </div>
      </Link>
    )
  }

  if (variant === 'wide' && collection.heroImage) {
    return (
      <Link
        href={collection.href}
        {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
        className={cn(
          'group relative flex h-64 w-full flex-row items-stretch overflow-hidden rounded-sm bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
          className,
        )}
      >
        <div className="relative h-full w-1/2 overflow-hidden">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={collection.heroImage.src} alt={collection.heroImage.alt} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105" />
        </div>
        <div className="flex w-1/2 flex-col justify-center gap-2 p-6">
          {collection.season ? (
            <p className="text-2xs font-semibold uppercase tracking-widest text-ink-500">{collection.season}</p>
          ) : null}
          <h3 className="font-serif text-xl text-ink-900">{collection.label}</h3>
          {collection.description ? (
            <p className="line-clamp-3 text-sm text-ink-700">{collection.description}</p>
          ) : null}
          <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-wider text-ink-900">
            Explore
            <ChevronRight className="h-3 w-3 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
          </span>
        </div>
      </Link>
    )
  }

  if (variant === 'list') {
    return (
      <div className={cn('group flex items-center gap-4 border-b border-stone-200 py-4', className)}>
        {collection.thumbnail ? (
          <Link href={collection.href} aria-hidden="true" tabIndex={-1} className="flex-shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={collection.thumbnail.src} alt="" className="h-20 w-20 rounded-sm object-cover" />
          </Link>
        ) : null}
        <div className="flex flex-1 flex-col">
          <div className="flex items-center gap-2">
            <Link
              href={collection.href}
              {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
              className="text-base font-medium text-ink-900 hover:underline focus:outline-none focus-visible:underline"
            >
              {collection.label}
            </Link>
            {collection.season ? (
              <span className="rounded-sm bg-paper-200 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-widest text-ink-700">
                {collection.season}
              </span>
            ) : null}
          </div>
          {collection.description ? (
            <p className="text-sm text-ink-500">{collection.description}</p>
          ) : null}
          {collection.tags && collection.tags.length > 0 ? (
            <ul className="mt-1.5 flex flex-wrap gap-1.5" role="list">
              {collection.tags.map(tag => (
                <li key={tag} className="text-2xs uppercase tracking-wider text-ink-500">#{tag}</li>
              ))}
            </ul>
          ) : null}
        </div>
        <div className="flex items-center gap-3 text-2xs text-ink-500">
          {collection.productCount !== undefined ? <span>{collection.productCount} pieces</span> : null}
          <Link href={collection.href} aria-label={`Open ${collection.label}`} className="text-ink-700 hover:text-ink-900 focus:outline-none focus-visible:underline">
            <ChevronRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    )
  }

  if (variant === 'compact') {
    return (
      <Link
        href={collection.href}
        {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
        className={cn(
          'group flex items-center gap-3 rounded-sm border border-stone-200 bg-paper-50 px-3 py-2.5 text-sm text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
          className,
        )}
      >
        {collection.thumbnail ? (
          <span aria-hidden="true" className="flex h-8 w-8 flex-shrink-0 overflow-hidden rounded-sm bg-paper-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={collection.thumbnail.src} alt="" className="h-full w-full object-cover" />
          </span>
        ) : null}
        <span className="flex flex-1 flex-col">
          <span className="font-medium">{collection.label}</span>
          {collection.productCount !== undefined ? (
            <span className="text-2xs text-ink-500">{collection.productCount} pieces</span>
          ) : null}
        </span>
        <ChevronRight className="h-3 w-3 text-ink-400 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
      </Link>
    )
  }

  return (
    <article className={cn('group flex flex-col', className)} aria-labelledby={`col-${collection.id}-label`}>
      <Link
        href={collection.href}
        {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
        className="relative block aspect-[3/4] overflow-hidden rounded-sm bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
      >
        {collection.thumbnail ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={collection.thumbnail.src}
            alt={collection.thumbnail.alt}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center text-xs uppercase tracking-widest text-ink-400">
            No image
          </div>
        )}
        {collection.featured ? (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-sm bg-ink-900 px-2 py-0.5 text-2xs font-semibold uppercase tracking-wider text-paper-50">
            <Sparkles className="h-3 w-3" aria-hidden="true" />
            Featured
          </span>
        ) : null}
      </Link>
      <div className="mt-3 flex flex-col gap-1">
        <Link
          href={collection.href}
          id={`col-${collection.id}-label`}
          {...(onSelect ? { onClick: () => onSelect(collection) } : {})}
          className="text-sm font-medium text-ink-900 hover:underline focus:outline-none focus-visible:underline"
        >
          {collection.label}
        </Link>
        <div className="flex items-center justify-between text-xs text-ink-500">
          {collection.productCount !== undefined ? <span>{collection.productCount} pieces</span> : null}
          {collection.season ? <span className="text-2xs uppercase tracking-wider">{collection.season}</span> : null}
        </div>
      </div>
    </article>
  )
}

export interface CollectionFeaturedProps {
  collection: BrowseCollection
  secondary?: BrowseCollection[]
  className?: string
  onSelect?: (collection: BrowseCollection) => void
}

export function CollectionFeatured({ collection, secondary, className, onSelect }: CollectionFeaturedProps): React.ReactElement {
  return (
    <section aria-labelledby="featured-collection" className={cn('flex flex-col gap-6', className)}>
      <h2 id="featured-collection" className="font-serif text-2xl text-ink-900">
        Featured collection
      </h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <CollectionCard collection={collection} variant="feature" {...(onSelect ? { onSelect } : {})} />
        </div>
        {secondary && secondary.length > 0 ? (
          <ul role="list" className="grid grid-cols-1 gap-4">
            {secondary.map(c => (
              <li key={c.id}>
                <CollectionCard collection={c} variant="wide" {...(onSelect ? { onSelect } : {})} />
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </section>
  )
}

export interface CollectionGridProps {
  collections: BrowseCollection[]
  variant?: 'grid' | 'compact' | 'list'
  columns?: 2 | 3 | 4
  emptyLabel?: string
  className?: string
  onSelect?: (collection: BrowseCollection) => void
  heading?: string
  headingId?: string
}

const COLLECTION_COL_CLASS: Record<NonNullable<CollectionGridProps['columns']>, string> = {
  2: 'grid-cols-1 sm:grid-cols-2',
  3: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3',
  4: 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4',
}

export function CollectionGrid({
  collections,
  variant = 'grid',
  columns = 3,
  emptyLabel = 'No collections found',
  className,
  onSelect,
  heading,
  headingId,
}: CollectionGridProps): React.ReactElement {
  if (collections.length === 0) {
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
        <ul role="list" className={cn('flex flex-col', className)}>
          {collections.map(c => (
            <li key={c.id}>
              <CollectionCard collection={c} variant="list" {...(onSelect ? { onSelect } : {})} />
            </li>
          ))}
        </ul>
      ) : (
        <ul role="list" className={cn('grid gap-6', COLLECTION_COL_CLASS[columns], className)}>
          {collections.map(c => (
            <li key={c.id}>
              <CollectionCard
                collection={c}
                variant={variant === 'compact' ? 'compact' : 'grid'}
                {...(onSelect ? { onSelect } : {})}
              />
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

export interface CollectionTabsProps {
  collections: BrowseCollection[]
  activeId?: string
  defaultActiveId?: string
  onChange?: (collection: BrowseCollection) => void
  className?: string
  size?: 'sm' | 'md'
}

export function CollectionTabs({
  collections,
  activeId,
  defaultActiveId,
  onChange,
  className,
  size = 'md',
}: CollectionTabsProps): React.ReactElement {
  const reactId = useId()
  const isControlled = activeId !== undefined
  const [internalActive, setInternalActive] = useState<string>(defaultActiveId ?? collections[0]?.id ?? '')
  const currentId = isControlled ? activeId : internalActive
  const tablistId = `coltabs-${reactId}`
  const refs = useRef<Record<string, HTMLButtonElement | null>>({})

  useEffect(() => {
    if (currentId) refs.current[currentId]?.focus()
  }, [currentId])

  const handleSelect = (col: BrowseCollection) => {
    if (!isControlled) setInternalActive(col.id)
    onChange?.(col)
  }

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, currentIndex: number) => {
    if (e.key === 'ArrowRight') {
      e.preventDefault()
      const next = collections[(currentIndex + 1) % collections.length]
      if (next) handleSelect(next)
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault()
      const prev = collections[(currentIndex - 1 + collections.length) % collections.length]
      if (prev) handleSelect(prev)
    } else if (e.key === 'Home') {
      e.preventDefault()
      const first = collections[0]
      if (first) handleSelect(first)
    } else if (e.key === 'End') {
      e.preventDefault()
      const last = collections[collections.length - 1]
      if (last) handleSelect(last)
    }
  }

  return (
    <div role="tablist" id={tablistId} aria-label="Collection tabs" className={cn('flex w-full overflow-x-auto', className)}>
      {collections.map((col, i) => {
        const isActive = col.id === currentId
        return (
          <button
            key={col.id}
            type="button"
            role="tab"
            id={`${tablistId}-tab-${col.id}`}
            aria-selected={isActive}
            aria-controls={`${tablistId}-panel-${col.id}`}
            tabIndex={isActive ? 0 : -1}
            ref={el => {
              refs.current[col.id] = el
            }}
            onClick={() => handleSelect(col)}
            onKeyDown={e => handleKeyDown(e, i)}
            className={cn(
              'flex-shrink-0 border-b-2 px-4 py-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
              size === 'sm' ? 'text-xs' : 'text-sm',
              isActive
                ? 'border-ink-900 text-ink-900'
                : 'border-transparent text-ink-500 hover:border-stone-300 hover:text-ink-900',
            )}
          >
            {col.label}
          </button>
        )
      })}
    </div>
  )
}

export interface CollectionPanelsProps {
  collections: BrowseCollection[]
  activeId: string
  className?: string
  renderPanel: (collection: BrowseCollection) => React.ReactNode
}

export function CollectionPanels({ collections, activeId, className, renderPanel }: CollectionPanelsProps): React.ReactElement {
  const reactId = useId()
  return (
    <div className={className}>
      {collections.map(col => {
        const isActive = col.id === activeId
        return (
          <div
            key={col.id}
            role="tabpanel"
            id={`coltabs-${reactId}-panel-${col.id}`}
            aria-labelledby={`coltabs-${reactId}-tab-${col.id}`}
            hidden={!isActive}
            tabIndex={0}
          >
            {isActive ? renderPanel(col) : null}
          </div>
        )
      })}
    </div>
  )
}

export interface CollectionBrowserProps {
  collections: BrowseCollection[]
  layout?: 'grid' | 'list' | 'compact'
  columns?: 2 | 3 | 4
  showFeaturedFirst?: boolean
  showFeatured?: boolean
  showTabs?: boolean
  onSelect?: (collection: BrowseCollection) => void
  className?: string
  heading?: string
}

export function CollectionBrowser({
  collections,
  layout = 'grid',
  columns = 3,
  showFeaturedFirst = false,
  showFeatured = true,
  showTabs = false,
  onSelect,
  className,
  heading,
}: CollectionBrowserProps): React.ReactElement {
  const reactId = useId()
  const [activeTabId, setActiveTabId] = useState<string>(collections[0]?.id ?? '')
  const ordered = showFeaturedFirst
    ? [...collections].sort((a, b) => Number(!!b.featured) - Number(!!a.featured))
    : collections
  const featured = ordered.find(c => c.featured)
  const secondary = ordered.filter(c => c.featured).slice(1, 3)
  const rest = ordered.filter(c => !c.featured)
  const tabsPresent = showTabs && collections.length > 0
  return (
    <section aria-labelledby={heading ? `cbrowse-${reactId}` : undefined} className={className}>
      {heading ? (
        <h2 id={`cbrowse-${reactId}`} className="mb-6 font-serif text-2xl text-ink-900">
          {heading}
        </h2>
      ) : null}
      {tabsPresent ? (
        <CollectionTabs
          collections={collections}
          activeId={activeTabId}
          onChange={c => setActiveTabId(c.id)}
          className="mb-6 border-b border-stone-200"
        />
      ) : null}
      {showFeatured && featured ? (
        <CollectionFeatured
          collection={featured}
          secondary={secondary}
          {...(onSelect ? { onSelect } : {})}
          className="mb-12"
        />
      ) : null}
      <CollectionGrid
        collections={rest.length > 0 ? rest : ordered}
        variant={layout}
        columns={columns}
        {...(onSelect ? { onSelect } : {})}
        {...(rest.length > 0 ? { heading: 'All collections' } : {})}
        headingId={`cbrowse-grid-${reactId}`}
      />
    </section>
  )
}

export interface CollectionHeaderProps {
  collection: BrowseCollection
  breadcrumbs?: { label: string; href?: string }[]
  className?: string
}

export function CollectionHeader({ collection, breadcrumbs, className }: CollectionHeaderProps): React.ReactElement {
  return (
    <header
      className={cn('relative overflow-hidden bg-paper-200', className)}
      aria-labelledby="col-header-title"
    >
      {collection.heroImage ? (
        <div className="absolute inset-0" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={collection.heroImage.src} alt="" className="h-full w-full object-cover opacity-40" />
        </div>
      ) : null}
      <div className="relative mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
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
        {collection.season ? (
          <p className="text-2xs font-semibold uppercase tracking-widest text-ink-700">{collection.season}</p>
        ) : null}
        <h1 id="col-header-title" className="mt-2 font-serif text-4xl text-ink-900 sm:text-5xl">
          {collection.label}
        </h1>
        {collection.description ? (
          <p className="mt-3 max-w-2xl text-base text-ink-700">{collection.description}</p>
        ) : null}
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-ink-700">
          {collection.productCount !== undefined ? (
            <span className="flex items-center gap-1.5">
              <Tag className="h-3.5 w-3.5" aria-hidden="true" />
              {collection.productCount} pieces
            </span>
          ) : null}
          {collection.releaseDate ? (
            <span className="flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
              Released {new Date(collection.releaseDate).toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </span>
          ) : null}
          {collection.curator ? (
            <span>Curated by {collection.curator}</span>
          ) : null}
        </div>
      </div>
    </header>
  )
}

export interface CollectionSelectProps {
  collections: BrowseCollection[]
  value?: string
  defaultValue?: string
  onChange?: (collection: BrowseCollection) => void
  className?: string
  label?: string
}

export function CollectionSelect({ collections, value, defaultValue, onChange, className, label = 'Jump to collection' }: CollectionSelectProps): React.ReactElement {
  const isControlled = value !== undefined
  const [internal, setInternal] = useState<string>(defaultValue ?? collections[0]?.id ?? '')
  const current = isControlled ? value : internal
  const handleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const next = e.target.value
    if (!isControlled) setInternal(next)
    const col = collections.find(c => c.id === next)
    if (col) onChange?.(col)
  }
  return (
    <label className={cn('flex items-center gap-2 text-sm', className)}>
      <span className="sr-only">{label}</span>
      <ChevronDown className="h-3.5 w-3.5 text-ink-500" aria-hidden="true" />
      <select
        value={current}
        onChange={handleChange}
        className="appearance-none rounded-sm border border-stone-300 bg-paper-50 py-2 pl-3 pr-8 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
        aria-label={label}
      >
        {collections.map(c => (
          <option key={c.id} value={c.id}>
            {c.label}
          </option>
        ))}
      </select>
    </label>
  )
}
