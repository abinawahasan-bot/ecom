'use client'

import { useId, useState, useEffect, useRef, type KeyboardEvent } from 'react'
import { ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { PaginationInfo, PaginationLayout } from './browse-types'
import { buildPaginationInfo } from './pagination-helpers'

function getPageRange(current: number, total: number, siblingCount = 1): (number | 'ellipsis')[] {
  const totalNumbers = siblingCount * 2 + 5
  if (total <= totalNumbers) {
    return Array.from({ length: total }, (_, i) => i + 1)
  }
  const leftSibling = Math.max(current - siblingCount, 1)
  const rightSibling = Math.min(current + siblingCount, total)
  const showLeftEllipsis = leftSibling > 2
  const showRightEllipsis = rightSibling < total - 1
  const range: (number | 'ellipsis')[] = []
  range.push(1)
  if (showLeftEllipsis) range.push('ellipsis')
  for (let i = leftSibling; i <= rightSibling; i++) {
    if (i !== 1 && i !== total) range.push(i)
  }
  if (showRightEllipsis) range.push('ellipsis')
  if (total !== 1) range.push(total)
  return range
}

export interface PaginationProps {
  info: PaginationInfo
  onPageChange?: (page: number) => void
  siblingCount?: number
  showFirstLast?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
  ariaLabel?: string
}

export function Pagination({
  info,
  onPageChange,
  siblingCount = 1,
  showFirstLast = true,
  size = 'md',
  className,
  ariaLabel = 'Pagination',
}: PaginationProps): React.ReactElement {
  const reactId = useId()
  const navId = `pagination-${reactId}`
  const range = getPageRange(info.page, info.totalPages, siblingCount)
  const SIZE: Record<NonNullable<PaginationProps['size']>, string> = {
    sm: 'h-8 min-w-[2rem] text-xs',
    md: 'h-10 min-w-[2.5rem] text-sm',
    lg: 'h-12 min-w-[3rem] text-base',
  }
  const goTo = (page: number) => {
    if (page < 1 || page > info.totalPages || page === info.page) return
    onPageChange?.(page)
  }
  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>, page: number) => {
    if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      goTo(page)
    }
  }
  return (
    <nav
      id={navId}
      aria-label={ariaLabel}
      className={cn('flex items-center justify-center', className)}
    >
      <ul role="list" className="flex flex-wrap items-center gap-1">
        {showFirstLast ? (
          <li>
            <button
              type="button"
              onClick={() => goTo(1)}
              disabled={!info.hasPrevious}
              aria-label="Go to first page"
              className={cn(
                'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-40',
                SIZE[size],
              )}
            >
              <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </li>
        ) : null}
        <li>
          <button
            type="button"
            onClick={() => goTo(info.page - 1)}
            disabled={!info.hasPrevious}
            aria-label="Go to previous page"
            className={cn(
              'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-40',
              SIZE[size],
            )}
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </li>
        {range.map((p, i) => {
          if (p === 'ellipsis') {
            return (
              <li key={`e-${i}`} aria-hidden="true">
                <span className={cn('inline-flex items-center justify-center px-1 text-ink-500', SIZE[size])}>…</span>
              </li>
            )
          }
          const isActive = p === info.page
          return (
            <li key={p}>
              <button
                type="button"
                onClick={() => goTo(p)}
                onKeyDown={e => handleKeyDown(e, p)}
                aria-current={isActive ? 'page' : undefined}
                aria-label={`Go to page ${p}`}
                className={cn(
                  'inline-flex items-center justify-center rounded-sm border px-2 font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  SIZE[size],
                  isActive
                    ? 'border-ink-900 bg-ink-900 text-paper-100'
                    : 'border-stone-300 bg-paper-50 text-ink-900 hover:border-ink-900',
                )}
              >
                {p}
              </button>
            </li>
          )
        })}
        <li>
          <button
            type="button"
            onClick={() => goTo(info.page + 1)}
            disabled={!info.hasNext}
            aria-label="Go to next page"
            className={cn(
              'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-40',
              SIZE[size],
            )}
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </li>
        {showFirstLast ? (
          <li>
            <button
              type="button"
              onClick={() => goTo(info.totalPages)}
              disabled={!info.hasNext}
              aria-label="Go to last page"
              className={cn(
                'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-40',
                SIZE[size],
              )}
            >
              <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </li>
        ) : null}
      </ul>
    </nav>
  )
}

export interface PaginationInfoViewProps {
  info: PaginationInfo
  className?: string
  emptyLabel?: string
}

export function PaginationInfoView({ info, className, emptyLabel = 'No results' }: PaginationInfoViewProps): React.ReactElement {
  if (info.totalItems === 0) {
    return <p className={cn('text-xs text-ink-500', className)}>{emptyLabel}</p>
  }
  return (
    <p className={cn('text-xs text-ink-500', className)} aria-live="polite">
      Showing <span className="font-medium text-ink-900">{info.startIndex}</span>–
      <span className="font-medium text-ink-900">{info.endIndex}</span> of{' '}
      <span className="font-medium text-ink-900">{info.totalItems}</span>
    </p>
  )
}

export interface PageSizeSelectorProps {
  pageSize: number
  totalItems?: number
  onChange?: (pageSize: number) => void
  options?: number[]
  className?: string
  label?: string
}

export function PageSizeSelector({
  pageSize,
  onChange,
  options = [12, 24, 48, 96],
  className,
  label = 'Items per page',
}: PageSizeSelectorProps): React.ReactElement {
  return (
    <label className={cn('inline-flex items-center gap-2 text-sm', className)}>
      <span className="text-2xs uppercase tracking-wider text-ink-500">{label}</span>
      <select
        value={pageSize}
        onChange={e => onChange?.(Number(e.target.value))}
        className="appearance-none rounded-sm border border-stone-300 bg-paper-50 py-1.5 pl-3 pr-8 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
        aria-label={label}
      >
        {options.map(o => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  )
}

export interface LoadMoreProps {
  info: PaginationInfo
  onLoadMore?: () => void
  isLoading?: boolean
  loadingText?: string
  loadMoreText?: string
  noMoreText?: string
  className?: string
}

export function LoadMore({
  info,
  onLoadMore,
  isLoading = false,
  loadingText = 'Loading…',
  loadMoreText = 'Load more',
  noMoreText = 'No more results',
  className,
}: LoadMoreProps): React.ReactElement {
  if (!info.hasNext && info.totalItems > 0) {
    return (
      <div className={cn('flex flex-col items-center gap-2', className)}>
        <p className="text-xs text-ink-500">{noMoreText}</p>
      </div>
    )
  }
  return (
    <div className={cn('flex flex-col items-center gap-2', className)}>
      <button
        type="button"
        onClick={() => onLoadMore?.()}
        disabled={isLoading}
        aria-busy={isLoading || undefined}
        className="inline-flex h-11 items-center justify-center gap-2 rounded-sm border border-ink-900 bg-paper-50 px-6 text-sm font-medium text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {isLoading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            {loadingText}
          </>
        ) : (
          loadMoreText
        )}
      </button>
    </div>
  )
}

export interface InfiniteScrollProps {
  info: PaginationInfo
  onLoadMore?: () => void
  isLoading?: boolean
  hasMore?: boolean
  loadingText?: string
  endText?: string
  rootMargin?: string
  className?: string
  children?: React.ReactNode
}

export function InfiniteScroll({
  info,
  onLoadMore,
  isLoading = false,
  hasMore,
  loadingText = 'Loading more results…',
  endText = 'You\u2019ve reached the end',
  rootMargin = '200px',
  className,
  children,
}: InfiniteScrollProps): React.ReactElement {
  const sentinelRef = useRef<HTMLDivElement>(null)
  const isLoadingRef = useRef(isLoading)
  isLoadingRef.current = isLoading
  const effectiveHasMore = hasMore ?? info.hasNext
  useEffect(() => {
    if (!effectiveHasMore) return
    if (!sentinelRef.current) return
    if (typeof IntersectionObserver === 'undefined') return
    const observer = new IntersectionObserver(
      entries => {
        for (const entry of entries) {
          if (entry.isIntersecting && !isLoadingRef.current) {
            onLoadMore?.()
          }
        }
      },
      { rootMargin },
    )
    observer.observe(sentinelRef.current)
    return () => observer.disconnect()
  }, [effectiveHasMore, onLoadMore, rootMargin])
  return (
    <div className={className}>
      {children}
      <div ref={sentinelRef} aria-hidden="true" className="h-1" />
      {isLoading ? (
        <div className="flex items-center justify-center gap-2 py-4 text-sm text-ink-500" role="status" aria-live="polite">
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingText}
        </div>
      ) : null}
      {!effectiveHasMore ? (
        <p className="py-4 text-center text-xs text-ink-500">{endText}</p>
      ) : null}
    </div>
  )
}

export interface JumpToPageProps {
  totalPages: number
  onChange?: (page: number) => void
  className?: string
  label?: string
  currentPage?: number
}

export function JumpToPage({ totalPages, onChange, className, label = 'Jump to page', currentPage }: JumpToPageProps): React.ReactElement {
  const [value, setValue] = useState<string>(currentPage !== undefined ? String(currentPage) : '')
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    const n = Number(value)
    if (Number.isFinite(n) && n >= 1 && n <= totalPages) {
      onChange?.(n)
    }
  }
  return (
    <form onSubmit={handleSubmit} className={cn('inline-flex items-center gap-2 text-sm', className)}>
      <label htmlFor="jump-to-page" className="text-2xs uppercase tracking-wider text-ink-500">{label}</label>
      <input
        id="jump-to-page"
        type="number"
        min={1}
        max={totalPages}
        value={value}
        onChange={e => setValue(e.target.value)}
        className="h-9 w-16 rounded-sm border border-stone-300 bg-paper-50 px-2 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
      />
      <span className="text-2xs text-ink-500">of {totalPages}</span>
      <button
        type="submit"
        className="inline-flex h-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
      >
        Go
      </button>
    </form>
  )
}

export interface PaginationControlProps {
  page: number
  pageSize: number
  totalItems: number
  onPageChange?: (page: number) => void
  onPageSizeChange?: (pageSize: number) => void
  layout?: PaginationLayout
  showInfo?: boolean
  showPageSize?: boolean
  showJumpToPage?: boolean
  pageSizeOptions?: number[]
  className?: string
  loadMore?: () => void
  isLoading?: boolean
  siblingCount?: number
  size?: 'sm' | 'md' | 'lg'
}

export function PaginationControl({
  page,
  pageSize,
  totalItems,
  onPageChange,
  onPageSizeChange,
  layout = 'numbered',
  showInfo = true,
  showPageSize = true,
  showJumpToPage = false,
  pageSizeOptions,
  className,
  loadMore,
  isLoading = false,
  siblingCount,
  size = 'md',
}: PaginationControlProps): React.ReactElement {
  const info = buildPaginationInfo(page, pageSize, totalItems)
  if (info.totalItems === 0) {
    return showInfo ? (
      <div className={cn('flex flex-col items-center gap-3', className)}>
        <PaginationInfoView info={info} />
      </div>
    ) : <></> as unknown as React.ReactElement
  }
  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {(showInfo || showPageSize) ? (
        <div className="flex flex-wrap items-center justify-between gap-3">
          {showInfo ? <PaginationInfoView info={info} /> : <span />}
          {showPageSize && onPageSizeChange ? (
            <PageSizeSelector
              pageSize={pageSize}
              {...(onPageSizeChange ? { onChange: onPageSizeChange } : {})}
              {...(pageSizeOptions ? { options: pageSizeOptions } : {})}
            />
          ) : null}
        </div>
      ) : null}
      {layout === 'numbered' ? (
        <Pagination
          info={info}
          {...(onPageChange ? { onPageChange } : {})}
          {...(siblingCount !== undefined ? { siblingCount } : {})}
          size={size}
        />
      ) : null}
      {layout === 'load-more' ? (
        <LoadMore
          info={info}
          {...(loadMore ? { onLoadMore: loadMore } : {})}
          isLoading={isLoading}
        />
      ) : null}
      {layout === 'infinite' ? (
        <InfiniteScroll
          info={info}
          {...(loadMore ? { onLoadMore: loadMore } : {})}
          isLoading={isLoading}
        />
      ) : null}
      {showJumpToPage && layout === 'numbered' ? (
        <div className="flex justify-center">
          <JumpToPage totalPages={info.totalPages} {...(onPageChange ? { onChange: onPageChange } : {})} currentPage={info.page} />
        </div>
      ) : null}
    </div>
  )
}
