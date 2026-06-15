'use client'

import { useMemo, useState, type ReactNode } from 'react'
import {
  CheckCircle2,
  ChevronDown,
  HelpCircle,
  MessageSquare,
  ShieldCheck,
  ThumbsUp,
  Search,
  X as XIcon,
} from 'lucide-react'
import { Modal, Button } from '@/components/ui'
import { cn } from '@/lib/utils'

export interface ProductQAEntry {
  id: string
  question: string
  askedBy: { name: string; verifiedBuyer?: boolean; location?: string; askCount?: number }
  askedAt: string | Date
  answers: ProductQAAnswer[]
  voteCount?: number
  isStaffAnswered?: boolean
  category?: string
}

export interface ProductQAAnswer {
  id: string
  body: string
  author: { name: string; title?: string; isMerchant?: boolean; isStaff?: boolean; verifiedBuyer?: boolean }
  createdAt: string | Date
  voteCount?: number
  isOfficial?: boolean
  isAccepted?: boolean
}

export interface ProductQAProps {
  productId: string
  productName: string
  entries: ProductQAEntry[]
  onAskQuestion?: (data: { productId: string; question: string; category?: string }) => Promise<void> | void
  onVoteQuestion?: (questionId: string) => void
  onVoteAnswer?: (questionId: string, answerId: string) => void
  pageSize?: number
  searchPlaceholder?: string
  emptyState?: ReactNode
  showSearch?: boolean
  showCategories?: boolean
  categories?: { id: string; label: string }[]
  className?: string
  id?: string
  maxQuestionLength?: number
  isAuthenticated?: boolean
  showSignInPrompt?: boolean
  signInPromptLabel?: string
  onSignIn?: () => void
}

function formatDate(d: string | Date, locale = 'en-US'): string {
  const date = typeof d === 'string' ? new Date(d) : d
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString(locale, { year: 'numeric', month: 'long', day: 'numeric' })
}

function AnswerCard({
  answer,
  questionId,
  onVote,
}: {
  answer: ProductQAAnswer
  questionId: string
  onVote?: (qid: string, aid: string) => void
}): React.ReactElement {
  const [voted, setVoted] = useState(false)
  const [localCount, setLocalCount] = useState(answer.voteCount ?? 0)

  const handleVote = () => {
    setVoted(v => {
      const next = !v
      setLocalCount(c => c + (next ? 1 : -1))
      return next
    })
    onVote?.(questionId, answer.id)
  }

  return (
    <article
      data-testid={`qa-answer-${answer.id}`}
      aria-label={`Answer by ${answer.author.name}`}
      className={cn(
        'rounded-sm border border-stone-200 bg-paper-50 p-4',
        answer.isOfficial ? 'border-sage-300 bg-sage-50/40' : '',
      )}
    >
      <header className="mb-2 flex flex-wrap items-center gap-2 text-xs text-ink-700">
        <span className="font-medium text-ink-900">{answer.author.name}</span>
        {answer.author.title ? <span className="text-ink-500">· {answer.author.title}</span> : null}
        {answer.author.isMerchant || answer.isOfficial ? (
          <span className="inline-flex items-center gap-1 rounded-sm bg-sage-100 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-sage-700">
            <ShieldCheck className="h-3 w-3" aria-hidden="true" />
            Merchant
          </span>
        ) : null}
        {answer.author.verifiedBuyer ? (
          <span className="inline-flex items-center gap-1 rounded-sm bg-paper-200 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-ink-700">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Verified buyer
          </span>
        ) : null}
        {answer.isAccepted ? (
          <span className="inline-flex items-center gap-1 rounded-sm bg-sage-100 px-1.5 py-0.5 text-2xs font-medium uppercase tracking-wider text-sage-700">
            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
            Top answer
          </span>
        ) : null}
        <time
          dateTime={typeof answer.createdAt === 'string' ? answer.createdAt : answer.createdAt.toISOString()}
          className="ml-auto text-2xs uppercase tracking-wider text-ink-500"
        >
          {formatDate(answer.createdAt)}
        </time>
      </header>
      <p className="text-sm leading-relaxed text-ink-700">{answer.body}</p>
      {onVote ? (
        <footer className="mt-3 flex items-center gap-2 border-t border-stone-200 pt-3">
          <button
            type="button"
            onClick={handleVote}
            aria-pressed={voted}
            aria-label={`Helpful answer from ${answer.author.name}`}
            className={cn(
              'inline-flex items-center gap-1.5 text-xs text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline',
              voted ? 'text-ink-900' : '',
            )}
          >
            <ThumbsUp className={cn('h-3.5 w-3.5', voted ? 'fill-ink-900' : '')} aria-hidden="true" />
            Helpful{localCount > 0 ? ` (${localCount})` : ''}
          </button>
        </footer>
      ) : null}
    </article>
  )
}

function QuestionCard({
  entry,
  expanded,
  onToggle,
  onVote,
  onVoteAnswer,
  defaultExpanded = false,
}: {
  entry: ProductQAEntry
  expanded: boolean
  onToggle: () => void
  onVote?: (qid: string) => void
  onVoteAnswer?: (qid: string, aid: string) => void
  defaultExpanded?: boolean
}): React.ReactElement {
  const [voted, setVoted] = useState(false)
  const [localCount, setLocalCount] = useState(entry.voteCount ?? 0)
  const panelId = `qa-panel-${entry.id}`
  const triggerId = `qa-trigger-${entry.id}`

  const handleVote = () => {
    setVoted(v => {
      const next = !v
      setLocalCount(c => c + (next ? 1 : -1))
      return next
    })
    onVote?.(entry.id)
  }

  const sortedAnswers = useMemo(() => {
    const next = [...entry.answers]
    next.sort((a, b) => {
      if (a.isOfficial && !b.isOfficial) return -1
      if (!a.isOfficial && b.isOfficial) return 1
      if (a.isAccepted && !b.isAccepted) return -1
      if (!a.isAccepted && b.isAccepted) return 1
      return (b.voteCount ?? 0) - (a.voteCount ?? 0)
    })
    return next
  }, [entry.answers])

  return (
    <article
      data-testid={`qa-question-${entry.id}`}
      className="border-b border-stone-200 py-5"
    >
      <div className="flex gap-3">
        {onVote ? (
          <button
            type="button"
            onClick={handleVote}
            aria-pressed={voted}
            aria-label={`Helpful question: ${entry.question}`}
            className={cn(
              'flex h-9 flex-shrink-0 flex-col items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-2 text-2xs text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
              voted ? 'border-ink-900 bg-ink-900 text-paper-50' : '',
            )}
          >
            <ChevronDown className="h-3 w-3 -rotate-180" aria-hidden="true" />
            <span className="font-semibold">{localCount}</span>
          </button>
        ) : null}
        <div className="flex-1">
          <h3>
            <button
              type="button"
              id={triggerId}
              onClick={onToggle}
              aria-expanded={expanded}
              aria-controls={panelId}
              className="flex w-full items-start justify-between gap-2 text-left text-sm font-medium text-ink-900 transition-colors hover:text-ink-700 focus:outline-none focus-visible:underline"
            >
              <span className="flex flex-col gap-1">
                <span className="text-base">{entry.question}</span>
                <span className="text-2xs uppercase tracking-wider text-ink-500">
                  Asked by {entry.askedBy.name}
                  {entry.askedBy.verifiedBuyer ? ' · Verified buyer' : ''}
                  {entry.askedBy.location ? ` · ${entry.askedBy.location}` : ''}
                  {' · '}
                  <time dateTime={typeof entry.askedAt === 'string' ? entry.askedAt : entry.askedAt.toISOString()}>
                    {formatDate(entry.askedAt)}
                  </time>
                  {entry.isStaffAnswered ? ' · Answered by staff' : ''}
                </span>
              </span>
              <ChevronDown
                className={cn('mt-0.5 h-4 w-4 flex-shrink-0 transition-transform', expanded ? 'rotate-180' : '')}
                aria-hidden="true"
              />
            </button>
          </h3>
          {defaultExpanded || expanded ? (
            <div id={panelId} role="region" aria-labelledby={triggerId} className="mt-4 flex flex-col gap-3">
              {sortedAnswers.length === 0 ? (
                <p className="text-sm text-ink-500">No answers yet — be the first to help.</p>
              ) : (
                <ul role="list" className="flex flex-col gap-3">
                  {sortedAnswers.map(a => (
                    <li key={a.id}>
                      <AnswerCard
                        answer={a}
                        questionId={entry.id}
                        {...(onVoteAnswer ? { onVote: onVoteAnswer } : {})}
                      />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  )
}

export function ProductQA({
  productId,
  productName,
  entries,
  onAskQuestion,
  onVoteQuestion,
  onVoteAnswer,
  pageSize = 5,
  searchPlaceholder = 'Search questions',
  emptyState,
  showSearch = true,
  showCategories = false,
  categories = [],
  className,
  id,
  maxQuestionLength = 250,
  isAuthenticated = true,
  showSignInPrompt = true,
  signInPromptLabel = 'Sign in to ask',
  onSignIn,
}: ProductQAProps): React.ReactElement {
  const [query, setQuery] = useState('')
  const [activeCategory, setActiveCategory] = useState<string | undefined>(undefined)
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set())
  const [sort, setSort] = useState<'recent' | 'helpful'>('recent')
  const [page, setPage] = useState(1)
  const [askOpen, setAskOpen] = useState(false)
  const [draftQuestion, setDraftQuestion] = useState('')
  const [draftCategory, setDraftCategory] = useState<string | undefined>(undefined)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [submitSuccess, setSubmitSuccess] = useState(false)

  const toggleExpanded = (qid: string) => {
    setExpandedIds(prev => {
      const next = new Set(prev)
      if (next.has(qid)) next.delete(qid)
      else next.add(qid)
      return next
    })
  }

  const handleAskClick = () => {
    if (!isAuthenticated) {
      onSignIn?.()
      return
    }
    setAskOpen(true)
  }

  const handleSubmit = async () => {
    const trimmed = draftQuestion.trim()
    if (trimmed.length === 0) {
      setSubmitError('Please type a question.')
      return
    }
    if (trimmed.length > maxQuestionLength) {
      setSubmitError(`Question must be ${maxQuestionLength} characters or fewer.`)
      return
    }
    setSubmitting(true)
    setSubmitError(null)
    try {
      await onAskQuestion?.({ productId, question: trimmed, ...(draftCategory !== undefined ? { category: draftCategory } : {}) })
      setSubmitSuccess(true)
      setSubmitting(false)
      setTimeout(() => {
        setAskOpen(false)
        setSubmitSuccess(false)
        setDraftQuestion('')
        setDraftCategory(undefined)
      }, 1500)
    } catch {
      setSubmitError('Could not submit your question. Please try again.')
      setSubmitting(false)
    }
  }

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return entries.filter(e => {
      if (activeCategory && e.category !== activeCategory) return false
      if (q.length > 0) {
        const inQ = e.question.toLowerCase().includes(q)
        const inA = e.answers.some(a => a.body.toLowerCase().includes(q))
        if (!inQ && !inA) return false
      }
      return true
    })
  }, [entries, query, activeCategory])

  const sorted = useMemo(() => {
    const next = [...filtered]
    if (sort === 'helpful') {
      next.sort((a, b) => (b.voteCount ?? 0) - (a.voteCount ?? 0))
    } else {
      next.sort((a, b) => {
        const ad = typeof a.askedAt === 'string' ? new Date(a.askedAt).getTime() : a.askedAt.getTime()
        const bd = typeof b.askedAt === 'string' ? new Date(b.askedAt).getTime() : b.askedAt.getTime()
        return bd - ad
      })
    }
    return next
  }, [filtered, sort])

  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize))
  const paged = sorted.slice((page - 1) * pageSize, page * pageSize)

  const stats = useMemo(() => {
    const answered = entries.filter(e => e.answers.length > 0).length
    return { total: entries.length, answered }
  }, [entries])

  return (
    <section
      id={id}
      data-testid="product-qa"
      aria-label={`Questions and answers for ${productName}`}
      className={cn('flex w-full flex-col gap-6', className)}
    >
      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-col gap-1">
          <h2 className="font-serif text-2xl text-ink-900">Questions & answers</h2>
          <p className="text-sm text-ink-500" data-testid="qa-stats">
            {stats.total.toLocaleString()} question{stats.total === 1 ? '' : 's'}
            {' · '}
            {stats.answered.toLocaleString()} answered
          </p>
        </div>
        <Button
          type="button"
          variant="primary"
          size="md"
          leftIcon={<HelpCircle className="h-4 w-4" />}
          onClick={handleAskClick}
          data-testid="ask-question"
        >
          {!isAuthenticated && showSignInPrompt ? signInPromptLabel : 'Ask a question'}
        </Button>
      </header>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        {showSearch ? (
          <div className="relative flex-1 sm:max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={e => {
                setQuery(e.target.value)
                setPage(1)
              }}
              placeholder={searchPlaceholder}
              aria-label={searchPlaceholder}
              className="h-11 w-full rounded-sm border border-stone-300 bg-paper-50 pl-9 pr-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            />
            {query ? (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full p-1 text-ink-500 transition-colors hover:bg-paper-200 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <XIcon className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
          </div>
        ) : null}
        <label className="inline-flex items-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 px-2 py-1.5 text-xs text-ink-700">
          <span>Sort by</span>
          <select
            value={sort}
            onChange={e => {
              setSort(e.target.value as 'recent' | 'helpful')
              setPage(1)
            }}
            className="border-0 bg-transparent text-xs text-ink-900 focus:outline-none"
            aria-label="Sort questions"
            data-testid="qa-sort"
          >
            <option value="recent">Most recent</option>
            <option value="helpful">Most helpful</option>
          </select>
        </label>
      </div>

      {showCategories && categories.length > 0 ? (
        <ul className="flex flex-wrap gap-2" role="list" aria-label="Question categories">
          <li>
            <button
              type="button"
              onClick={() => {
                setActiveCategory(undefined)
                setPage(1)
              }}
              aria-pressed={activeCategory === undefined}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                activeCategory === undefined
                  ? 'border-ink-900 bg-ink-900 text-paper-50'
                  : 'border-stone-300 bg-paper-50 text-ink-700 hover:border-ink-900',
              )}
            >
              All
            </button>
          </li>
          {categories.map(c => (
            <li key={c.id}>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(c.id)
                  setPage(1)
                }}
                aria-pressed={activeCategory === c.id}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                  activeCategory === c.id
                    ? 'border-ink-900 bg-ink-900 text-paper-50'
                    : 'border-stone-300 bg-paper-50 text-ink-700 hover:border-ink-900',
                )}
              >
                {c.label}
              </button>
            </li>
          ))}
        </ul>
      ) : null}

      {sorted.length === 0 ? (
        <div
          data-testid="qa-empty"
          className="flex flex-col items-center gap-3 rounded-sm border border-dashed border-stone-300 bg-paper-50 p-12 text-center"
        >
          <MessageSquare className="h-8 w-8 text-ink-500" aria-hidden="true" />
          <p className="text-sm text-ink-700">
            {emptyState ?? 'No questions yet. Be the first to ask!'}
          </p>
        </div>
      ) : (
        <div data-testid="qa-list" className="border-t border-stone-200">
          {paged.map((e, idx) => (
            <QuestionCard
              key={e.id}
              entry={e}
              expanded={expandedIds.has(e.id) || idx === 0}
              onToggle={() => toggleExpanded(e.id)}
              {...(onVoteQuestion ? { onVote: onVoteQuestion } : {})}
              {...(onVoteAnswer ? { onVoteAnswer: onVoteAnswer } : {})}
              defaultExpanded={idx === 0}
            />
          ))}
        </div>
      )}

      {totalPages > 1 ? (
        <nav
          aria-label="Q&A pagination"
          className="flex items-center justify-center gap-2"
          data-testid="qa-pagination"
        >
          <button
            type="button"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page <= 1}
            aria-label="Previous page"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <ChevronDown className="h-3.5 w-3.5 rotate-90" aria-hidden="true" />
            Previous
          </button>
          <span className="text-xs text-ink-700" aria-live="polite">
            Page {page} of {totalPages}
          </span>
          <button
            type="button"
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            disabled={page >= totalPages}
            aria-label="Next page"
            className="inline-flex h-9 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-3 text-xs font-medium text-ink-700 transition-colors hover:border-ink-900 disabled:opacity-40 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            Next
            <ChevronDown className="h-3.5 w-3.5 -rotate-90" aria-hidden="true" />
          </button>
        </nav>
      ) : null}

      <Modal
        open={askOpen}
        onOpenChange={setAskOpen}
        title={`Ask a question about ${productName}`}
        description="We typically answer within 1 business day."
        size="lg"
      >
        <form
          onSubmit={e => {
            e.preventDefault()
            handleSubmit()
          }}
          className="flex flex-col gap-4"
          data-testid="ask-form"
        >
          {showCategories && categories.length > 0 ? (
            <div>
              <label htmlFor="qa-category" className="mb-1 block text-2xs font-medium uppercase tracking-wider text-ink-500">
                Category (optional)
              </label>
              <select
                id="qa-category"
                value={draftCategory ?? ''}
                onChange={e => setDraftCategory(e.target.value || undefined)}
                className="h-11 w-full rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <option value="">Choose a category</option>
                {categories.map(c => (
                  <option key={c.id} value={c.id}>{c.label}</option>
                ))}
              </select>
            </div>
          ) : null}
          <div>
            <label htmlFor="qa-question" className="mb-1 block text-2xs font-medium uppercase tracking-wider text-ink-500">
              Your question
            </label>
            <textarea
              id="qa-question"
              value={draftQuestion}
              onChange={e => setDraftQuestion(e.target.value)}
              rows={4}
              maxLength={maxQuestionLength}
              required
              className="w-full rounded-sm border border-stone-300 bg-paper-50 p-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            />
            <p className="mt-1 text-2xs text-ink-500">
              {draftQuestion.length}/{maxQuestionLength}
            </p>
          </div>
          {submitError ? (
            <p role="alert" className="text-sm text-ember-700">{submitError}</p>
          ) : null}
          {submitSuccess ? (
            <p role="status" className="text-sm text-sage-700">Thanks! Your question has been submitted.</p>
          ) : null}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setAskOpen(false)}
              className="rounded-sm border border-stone-300 bg-paper-50 px-4 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-sm bg-ink-900 px-4 py-2.5 text-sm font-medium text-paper-100 transition-colors hover:bg-ink-800 disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              data-testid="submit-question"
            >
              {submitting ? 'Submitting…' : 'Submit question'}
            </button>
          </div>
        </form>
      </Modal>
    </section>
  )
}
