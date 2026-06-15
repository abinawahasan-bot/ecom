import type { FaqCategory, FaqItem, FaqLocale, FaqStatus } from '@/lib/faq'
import {
  computeHelpfulRate,
  formatDateTime,
  formatLocale,
  formatPercent,
  formatStatus,
  statusTone,
  truncate,
} from '@/lib/faq'

export type { FaqCategory, FaqItem, FaqLocale, FaqStatus }

export interface FaqItemView {
  id: string
  questionNumber: string
  question: string
  answer: string
  answerPreview: string
  categoryId: string
  categoryLabel: string
  tags: string[]
  status: FaqStatus
  locales: FaqLocale[]
  authorEmail: string
  viewCount: number
  helpfulCount: number
  notHelpfulCount: number
  helpfulRate: number
  helpfulRateLabel: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  statusLabel: string
  localesLabel: string
  questionPreview: string
  createdAt: string
  updatedAt: string
  publishedAt?: string
  archivedAt?: string
  publishedAtLabel: string
  updatedAtLabel: string
  hasVotes: boolean
  published: boolean
}

export function toFaqItemView(i: FaqItem, category: FaqCategory | undefined): FaqItemView {
  const helpfulRate = computeHelpfulRate(i.helpfulCount, i.notHelpfulCount)
  return {
    id: i.id,
    questionNumber: i.questionNumber,
    question: i.question,
    answer: i.answer,
    answerPreview: truncate(i.answer, 160),
    categoryId: i.categoryId,
    categoryLabel: category?.label ?? 'Uncategorized',
    tags: i.tags,
    status: i.status,
    locales: i.locales,
    authorEmail: i.authorEmail,
    viewCount: i.viewCount,
    helpfulCount: i.helpfulCount,
    notHelpfulCount: i.notHelpfulCount,
    helpfulRate,
    helpfulRateLabel: formatPercent(helpfulRate),
    tone: statusTone(i.status),
    statusLabel: formatStatus(i.status),
    localesLabel: i.locales.map((l) => formatLocale(l)).join(', '),
    questionPreview: truncate(i.question, 80),
    createdAt: i.createdAt,
    updatedAt: i.updatedAt,
    ...(i.publishedAt !== undefined ? { publishedAt: i.publishedAt } : {}),
    ...(i.archivedAt !== undefined ? { archivedAt: i.archivedAt } : {}),
    publishedAtLabel: i.publishedAt !== undefined ? formatDateTime(i.publishedAt) : '—',
    updatedAtLabel: formatDateTime(i.updatedAt),
    hasVotes: i.helpfulCount + i.notHelpfulCount > 0,
    published: i.status === 'published',
  }
}

export interface FaqCategoryView {
  id: string
  code: string
  label: string
  description: string
  order: number
  isActive: boolean
  itemCount: number
  parentId?: string
}

export function toFaqCategoryView(c: FaqCategory): FaqCategoryView {
  return {
    id: c.id,
    code: c.code,
    label: c.label,
    description: c.description,
    order: c.order,
    isActive: c.isActive,
    itemCount: c.itemCount,
    ...(c.parentId !== undefined ? { parentId: c.parentId } : {}),
  }
}

export interface FaqAnalyticsView {
  totalItems: number
  published: number
  draft: number
  archived: number
  totalCategories: number
  activeCategories: number
  totalViews: number
  totalHelpful: number
  totalNotHelpful: number
  helpfulRate: number
  helpfulRateLabel: string
  topViewed: FaqItemView[]
  topHelpful: FaqItemView[]
  zeroResultSearches: { term: string; count: number }[]
  topSearchTerms: { term: string; count: number }[]
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  summary: string
  byCategory: { code: string; label: string; count: number }[]
  byLocale: { locale: FaqLocale; label: string; count: number }[]
}

export function buildFaqAnalytics(items: FaqItemView[], categories: FaqCategoryView[], topViewed: FaqItem[], topHelpful: FaqItem[], zeroResultSearches: { term: string; count: number }[], topSearchTerms: { term: string; count: number }[]): FaqAnalyticsView {
  const totalItems = items.length
  const published = items.filter((i) => i.status === 'published').length
  const draft = items.filter((i) => i.status === 'draft').length
  const archived = items.filter((i) => i.status === 'archived').length
  const totalCategories = categories.length
  const activeCategories = categories.filter((c) => c.isActive).length
  const totalViews = items.reduce((s, i) => s + i.viewCount, 0)
  const totalHelpful = items.reduce((s, i) => s + i.helpfulCount, 0)
  const totalNotHelpful = items.reduce((s, i) => s + i.notHelpfulCount, 0)
  const totalVotes = totalHelpful + totalNotHelpful
  const helpfulRate = totalVotes > 0 ? totalHelpful / totalVotes : 0
  const tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' = published > 0 ? 'success' : draft > 0 ? 'warning' : 'neutral'
  const summary = `${totalItems} questions · ${published} published · ${totalViews.toLocaleString('en-US')} views · ${formatPercent(helpfulRate)} helpful`
  const byCategory = categories
    .slice()
    .sort((a, b) => b.itemCount - a.itemCount)
    .map((c) => ({ code: c.code, label: c.label, count: c.itemCount }))
  const byLocale: { locale: FaqLocale; label: string; count: number }[] = (['en', 'es', 'fr', 'de', 'ja'] as FaqLocale[]).map((l) => ({ locale: l, label: formatLocale(l), count: items.filter((i) => i.locales.includes(l)).length }))
  return {
    totalItems, published, draft, archived, totalCategories, activeCategories,
    totalViews, totalHelpful, totalNotHelpful,
    helpfulRate, helpfulRateLabel: formatPercent(helpfulRate),
    topViewed, topHelpful,
    zeroResultSearches, topSearchTerms, tone, summary, byCategory, byLocale,
  }
}

export function filterFaqItemsByStatus(items: FaqItemView[], status: FaqStatus | 'all'): FaqItemView[] {
  if (status === 'all') return items
  return items.filter((i) => i.status === status)
}

export function filterFaqItemsByCategory(items: FaqItemView[], categoryId: string | 'all'): FaqItemView[] {
  if (categoryId === 'all') return items
  return items.filter((i) => i.categoryId === categoryId)
}

export function faqStatusOptions(): { value: FaqStatus; label: string }[] {
  return [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' },
  ]
}
