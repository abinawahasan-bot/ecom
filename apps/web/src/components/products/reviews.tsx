'use client'

import { useMemo, useState, type ReactNode } from 'react'
import { Star, Filter, ChevronDown, ThumbsUp, MessageCircle } from 'lucide-react'
import { ReviewCard, type ReviewCardProps } from '@/components/ui/review-card'
import { Modal, Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface ReviewEntry extends Pick<ReviewCardProps, 'id' | 'author' | 'rating' | 'title' | 'body' | 'createdAt' | 'photos' | 'helpfulCount' | 'sellerReply' | 'attributes' | 'locale' | 'size' | 'showActions'> {
  verifiedBuyer?: boolean
  variantId?: string
}

export interface ReviewFacetGroup {
  id: string
  label: string
  values: { label: string; value: string; count: number }[]
}

export interface ReviewsProps {
  productId: string
  productName: string
  reviews: ReviewEntry[]
  rating: { value: number; count: number; distribution?: { stars: number; count: number }[] }
  facetGroups?: ReviewFacetGroup[]
  onHelpful?: (reviewId: string) => void
  onReport?: (reviewId: string) => void
  onWriteReview?: () => void
  showWriteReview?: boolean
  writeReviewLabel?: string
  pageSize?: number
  sortOptions?: { id: string; label: string; value: string }[]
  initialSort?: string
  onSortChange?: (sortId: string) => void
  filterValues?: Record<string, string | string[]>
  onFilterChange?: (id: string, value: string | string[] | null) => void
  emptyState?: ReactNode
  showRatingBreakdown?: boolean
  className?: string
  id?: string
  reviewSubmissionEnabled?: boolean
  maxTitleLength?: number
  maxBodyLength?: number
}

function StarBar({ value, max = 5, count }: { value: number; max?: number; count: number }): React.ReactElement {
  const pct = max > 0 ? (count > 0 ? Math.min(100, (value / max) * 100) : 0) : 0
  return (
    <div className="flex flex-1 items-center gap-2" aria-hidden="true">
      <div className="relative h-2 flex-1 overflow-hidden rounded-full bg-stone-200">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-ember-600"
          style={{ width: `${pct}%` }}
        />
      </div>
    </div>
  )
}

function average(numbers: number[]): number {
  if (numbers.length === 0) return 0
  return numbers.reduce((a, b) => a + b, 0) / numbers.length
}

export function Reviews({
  productName,
  reviews,
  rating,
  facetGroups = [],
  onHelpful,
  onReport,
  onWriteReview,
  showWriteReview = true,
  writeReviewLabel = 'Write a review',
  pageSize = 5,
  sortOptions = [
    { id: 'most-recent', label: 'Most recent', value: 'recent' },
    { id: 'most-helpful', label: 'Most helpful', value: 'helpful' },
    { id: 'highest', label: 'Highest rated', value: 'highest' },
    { id: 'lowest', label: 'Lowest rated', value: 'lowest' },
  ],
  initialSort,
  onSortChange,
  filterValues,
  onFilterChange,
  emptyState,
  showRatingBreakdown = true,
  className,
  id,
  reviewSubmissionEnabled = true,
  maxTitleLength = 100,
  maxBodyLength = 1500,
}: ReviewsProps): React.ReactElement {
  const [sortId, setSortId] = useState(initialSort ?? sortOptions[0]?.value ?? 'recent')
  const [internalFilters, setInternalFilters] = useState<Record<string, string | string[]>>({})
  const [page, setPage] = useState(1)
  const [writeOpen, setWriteOpen] = useState(false)
  const [draftTitle, setDraftTitle] = useState('')
  const [draftBody, setDraftBody] = useState('')
  const [draftRating, setDraftRating] = useState(0)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const filters = filterValues ?? internalFilters
  const setFilters = (id: string, value: string | string[] | null) => {
    if (onFilterChange) onFilterChange(id, value)
    else setInternalFilters(prev => {
      const next = { ...prev }
      if (value === null) delete next[id]
      else next[id] = value
      return next
    })
    setPage(1)
  }

  const filtered = useMemo(() => {
    return reviews.filter(r => {
      const isVerified = r.verifiedBuyer ?? r.author.verifiedBuyer ?? false
      for (const [fid, fv] of Object.entries(filters)) {
        if (fid === 'rating' && Array.isArray(fv) && fv.length > 0) {
          if (!fv.includes(String(Math.round(r.rating)))) return false
        } else if (fid === 'verified' && fv === 'verified' && !isVerified) {
          return false
        } else if (fid === 'photo' && fv === 'photo' && (!r.photos || r.photos.length === 0)) {
          return false
        } else if (Array.isArray(fv) && fv.length > 0) {
          if (!r.attributes) return false
          const attr = r.attributes.find(a => a.label.toLowerCase() === fid.toLowerCase())
          if (!attr) return false
          const wanted = (fv as string[]).map(v => v.toLowerCase())
          if (!wanted.includes(attr.value.toLowerCase())) return false
        }
      }
      return true
    })
  }, [reviews, filters])

  const sorted = useMemo(() => {
    const next = [...filtered]
    if (sortId === 'helpful') {
      next.sort((a, b) => (b.helpfulCount ?? 0) - (a.helpfulCount ?? 0))
    } else if (sortId === 'highest') {
      next.sort((a, b) => b.rating - a.rating)
    } else if (sortId === 'lowest') {
      next.sort((a, b) => a.rating - b.rating)
    } else {
      next.sort((a, b) => {
        const ad = typeof a.createdAt === 'string' ? new Date(a.createdAt).getTime() : a.createdAt.getTime()
        const bd = typeof b.createdAt === 'string' ? new Date(b.createdAt).getTime() : b.createdAt.getTime()
        return bd - ad
      })
    }
    return next
  }, [filtered, sortId])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize)

  const computedAverage = reviews.length > 0 ? average(reviews.map(r => r.rating)) : rating.value
  const distribution = useMemo(() => {
    if (rating.distribution) return rating.distribution
    const out = [5, 4, 3, 2, 1].map(stars => ({
      stars,
      count: reviews.filter(r => Math.round(r.rating) === stars).length,
    }))
    return out
  }, [rating.distribution, reviews])

  const recommendPct = useMemo(() => {
    if (reviews.length === 0) return null
    const wouldRec = reviews.filter(r => r.rating >= 4).length
    return Math.round((wouldRec / reviews.length) * 100)
  }, [reviews])

  const handleSort = (next: string) => {
    setSortId(next)
    setPage(1)
    onSortChange?.(next)
  }

  const handleWrite = () => {
    if (onWriteReview) onWriteReview()
    else if (reviewSubmissionEnabled) setWriteOpen(true)
  }

  const handleSubmit = async () => {
    if (draftTitle.length === 0 || draftBody.length === 0 || draftRating === 0) {
      setSubmitError('Please add a rating, title, and review.')
      return
    }
    if (draftTitle.length > maxTitleLength) {
      setSubmitError(`Title must be ${maxTitleLength} characters or fewer.`)
      return
    }
    if (draftBody.length > maxBodyLength) {
      setSubmitError(`Review must be ${maxBodyLength} characters or fewer.`)
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await new Promise(resolve => setTimeout(resolve, 100))
      setSubmitSuccess(true)
      setSubmitting(false)
      setTimeout(() => {
        setWriteOpen(false)
        setSubmitSuccess(false)
        setDraftTitle('')
        setDraftBody('')
        setDraftRating(0)
      }, 1500)
    } catch {
      setSubmitError('Could not submit review. Please try again.')
      setSubmitting(false)
    }
  }

  return (
    <section
      id={id}
      data-testid="reviews-section"
      aria-label={`Reviews for ${productName}`}
      className={cn('flex w-full flex-col gap-6', className)}
    >
      <header className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex flex-col gap-2">
          <h2 className="font-serif text-2xl text-ink-900" id={`${id ?? 'reviews'}-heading`}>
            Reviews
          </h2>
          <div className="flex items-center gap-2" data-testid="reviews-summary">
            <span
              role="img"
              aria-label={`${computedAverage.toFixed(1)} out of 5 stars`}
              className="inline-flex items-center text-ember-600"
            >
              {Array.from({ length: 5 }).map((_, i) => (
                <Star
                  key={i}
                  className={cn(
                    'h-4 w-4',
                    i < Math.round(computedAverage) ? 'fill-current' : 'fill-stone-200 text-stone-200',
                  )}
                  aria-hidden="true"
                />
              ))}
            </span>
            <span className="text-sm text-ink-900">{computedAverage.toFixed(1)}</span>
            <span className="text-sm text-ink-500">
              · {reviews.length.toLocaleString()} review{reviews.length === 1 ? '' : 's'}
            </span>
            {recommendPct !== null ? (
              <span className="ml-2 inline-flex items-center gap-1 rounded-sm bg-sage-50 px-2 py-0.5 text-2xs font-medium uppercase tracking-wider text-sage-700">
                <ThumbsUp className="h-3 w-3" aria-hidden="true" />
                {recommendPct}% recommend
              </span>
            ) : null}
          </div>
        </div>
        {showWriteReview ? (
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleWrite}
            leftIcon={<MessageCircle className="h-4 w-4" />}
            data-testid="write-review"
            disabled={!reviewSubmissionEnabled}
          >
            {writeReviewLabel}
          </Button>
        ) : null}
      </header>

      {showRatingBreakdown && reviews.length > 0 ? (
        <div
          className="grid grid-cols-1 gap-6 rounded-sm border border-stone-200 bg-paper-50 p-4 sm:grid-cols-[1fr_2fr]"
          aria-label="Rating breakdown"
          data-testid="rating-breakdown"
        >
          <div className="flex flex-col items-start gap-2">
            <div className="font-serif text-5xl text-ink-900">{computedAverage.toFixed(1)}</div>
            <div className="text-sm text-ink-500">out of 5</div>
            <div className="text-xs text-ink-500">
              Based on {reviews.length.toLocaleString()} review{reviews.length === 1 ? '' : 's'}
            </div>
          </div>
          <ul className="flex flex-col gap-1.5" role="list">
            {distribution.map(d => (
              <li key={d.stars} className="flex items-center gap-3 text-xs">
                <span className="inline-flex w-12 items-center justify-end gap-1 text-ink-700">
                  {d.stars} <Star className="h-3 w-3 fill-ember-600 text-ember-600" aria-hidden="true" />
                </span>
                <StarBar value={d.stars} count={d.count} />
                <span className="w-10 text-right text-ink-500">{d.count}</span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {facetGroups.length > 0 ? (
        <div className="flex flex-col gap-2">
          <h3 className="text-2xs font-medium uppercase tracking-wider text-ink-500">Filter reviews</h3>
          <div className="flex flex-wrap gap-2">
            {facetGroups.map(group => {
              const value = filters[group.id]
              const current = Array.isArray(value) ? value : value !== undefined ? [value] : []
              return (
                <fieldset key={group.id} aria-label={group.label} className="flex flex-col gap-1">
                  <legend className="text-2xs uppercase tracking-wider text-ink-500">{group.label}</legend>
                  <div className="flex flex-wrap gap-1.5">
                    {group.values.map(v => {
                      const isActive = current.includes(v.value)
                      return (
                        <button
                          key={v.value}
                          type="button"
                          aria-pressed={isActive}
                          onClick={() => {
                            if (current.includes(v.value)) {
                              const next = current.filter(c => c !== v.value)
                              setFilters(group.id, next.length > 0 ? next : null)
                            } else {
                              setFilters(group.id, [...current, v.value])
                            }
                          }}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                            isActive
                              ? 'border-ink-900 bg-ink-900 text-paper-50'
                              : 'border-stone-300 bg-paper-50 text-ink-700 hover:border-ink-900',
                          )}
                        >
                          {v.label}
                          {typeof v.count === 'number' ? (
                            <span className={cn('rounded-full px-1 text-2xs', isActive ? 'bg-paper-50/20' : 'bg-stone-200')}>
                              {v.count}
                            </span>
                          ) : null}
                        </button>
                      )
                    })}
                  </div>
                </fieldset>
              )
            })}
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-stone-200 pt-3">
        <p className="text-sm text-ink-700" data-testid="reviews-visible-count">
          Showing {paged.length} of {sorted.length} review{sorted.length === 1 ? '' : 's'}
        </p>
        {sortOptions.length > 0 ? (
          <label className="inline-flex items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-2 py-1.5 text-xs text-ink-700">
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sort by</span>
            <select
              value={sortId}
              onChange={e => handleSort(e.target.value)}
              className="border-0 bg-transparent text-xs text-ink-900 focus:outline-none"
              data-testid="reviews-sort"
              aria-label="Sort reviews"
            >
              {sortOptions.map(o => (
                <option key={o.id} value={o.value}>{o.label}</option>
              ))}
            </select>
          </label>
        ) : null}
      </div>

      {sorted.length === 0 ? (
        <div
          data-testid="reviews-empty"
          className="flex flex-col items-center gap-2 rounded-sm border border-dashed border-stone-300 bg-paper-50 p-12 text-center"
        >
          <p className="text-sm text-ink-700">{emptyState ?? 'No reviews match these filters.'}</p>
        </div>
      ) : (
        <ul data-testid="reviews-list" className="flex flex-col gap-4" role="list">
          {paged.map(r => (
            <li key={r.id}>
              <ReviewCard
                id={r.id}
                author={r.author}
                rating={r.rating}
                title={r.title}
                body={r.body}
                createdAt={r.createdAt}
                {...(r.photos !== undefined ? { photos: r.photos } : {})}
                {...(r.helpfulCount !== undefined ? { helpfulCount: r.helpfulCount } : {})}
                {...(r.sellerReply !== undefined ? { sellerReply: r.sellerReply } : {})}
                {...(r.attributes !== undefined ? { attributes: r.attributes } : {})}
                {...(r.locale !== undefined ? { locale: r.locale } : {})}
                {...(r.size !== undefined ? { size: r.size } : {})}
                {...(r.showActions !== undefined ? { showActions: r.showActions } : {})}
                {...(onHelpful ? { onHelpful: () => onHelpful(r.id) } : {})}
                {...(onReport ? { onReport: () => onReport(r.id) } : {})}
              />
            </li>
          ))}
        </ul>
      )}

      {totalPages > 1 ? (
        <nav aria-label="Reviews pagination" className="flex items-center justify-center gap-1" data-testid="reviews-pagination">
          <button
            type="button"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            aria-label="Previous reviews page"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <ChevronDown className="h-3.5 w-3.5 rotate-90" aria-hidden="true" />
            Previous
          </button>
          <span className="px-3 text-xs text-ink-700" aria-live="polite">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            aria-label="Next reviews page"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            Next
            <ChevronDown className="h-3.5 w-3.5 -rotate-90" aria-hidden="true" />
          </button>
        </nav>
      ) : null}

      <Modal
        open={writeOpen}
        onOpenChange={setWriteOpen}
        title={`Write a review for ${productName}`}
        description="Share what you loved and what could be better."
        size="lg"
      >
        <form
          onSubmit={e => {
            e.preventDefault()
            handleSubmit()
          }}
          className="flex flex-col gap-4"
          data-testid="write-review-form"
        >
          <div>
            <p className="mb-2 text-2xs font-medium uppercase tracking-wider text-ink-500">Your rating</p>
            <div role="radiogroup" aria-label="Your rating" className="inline-flex items-center gap-1">
              {Array.from({ length: 5 }).map((_, i) => {
                const val = i + 1
                const filled = draftRating >= val
                return (
                  <button
                    key={val}
                    type="button"
                    role="radio"
                    aria-checked={draftRating === val}
                    aria-label={`${val} star${val > 1 ? 's' : ''}`}
                    onClick={() => setDraftRating(val)}
                    className="rounded-sm p-1 text-ember-600 transition-colors hover:text-ember-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                  >
                    <Star
                      className={cn('h-6 w-6', filled ? 'fill-current' : 'fill-stone-200 text-stone-200')}
                      aria-hidden="true"
                    />
                  </button>
                )
              })}
            </div>
          </div>
          <div>
            <label htmlFor="review-title" className="mb-1 block text-2xs font-medium uppercase tracking-wider text-ink-500">
              Title
            </label>
            <input
              id="review-title"
              type="text"
              value={draftTitle}
              maxLength={maxTitleLength}
              onChange={e => setDraftTitle(e.target.value)}
              required
              className="h-11 w-full rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            />
            <p className="mt-1 text-2xs text-ink-500">
              {draftTitle.length}/{maxTitleLength}
            </p>
          </div>
          <div>
            <label htmlFor="review-body" className="mb-1 block text-2xs font-medium uppercase tracking-wider text-ink-500">
              Your review
            </label>
            <textarea
              id="review-body"
              value={draftBody}
              onChange={e => setDraftBody(e.target.value)}
              rows={6}
              maxLength={maxBodyLength}
              required
              className="w-full rounded-sm border border-stone-300 bg-paper-50 p-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            />
            <p className="mt-1 text-2xs text-ink-500">
              {draftBody.length}/{maxBodyLength}
            </p>
          </div>
          {submitError ? (
            <p role="alert" className="text-sm text-ember-700">{submitError}</p>
          ) : null}
          {submitSuccess ? (
            <p role="status" className="text-sm text-sage-700">Thanks! Your review has been submitted.</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setWriteOpen(false)}
              className="rounded-sm border border-stone-300 bg-paper-50 px-4 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-sm bg-ink-900 px-4 py-2.5 text-sm font-medium text-paper-100 transition-colors hover:bg-ink-800 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              data-testid="submit-review"
            >
              {submitting ? 'Submitting…' : 'Submit review'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  )
}
