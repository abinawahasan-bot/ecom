import type { StaticPage, StaticPageStatus, StaticPageTemplate, StaticPageSection, StaticPageSectionType } from '@/lib/pages'
import {
  formatDate,
  formatDateTime,
  formatPercent,
  formatSectionType,
  formatStatus,
  formatTemplate,
  readingTimeMinutes,
  statusTone,
  truncate,
  wordCount,
} from '@/lib/pages'

export type { StaticPage, StaticPageStatus, StaticPageTemplate, StaticPageSection, StaticPageSectionType }

export interface StaticPageSectionView {
  id: string
  type: StaticPageSectionType
  typeLabel: string
  title: string
  body: string
  bodyPreview: string
  order: number
  ctaLabel?: string
  ctaUrl?: string
  imageUrl?: string
  imageAlt?: string
  videoUrl?: string
  metadata: Record<string, string>
  hasCta: boolean
  hasMedia: boolean
}

export function toStaticPageSectionView(s: StaticPageSection): StaticPageSectionView {
  return {
    id: s.id,
    type: s.type,
    typeLabel: formatSectionType(s.type),
    title: s.title,
    body: s.body,
    bodyPreview: truncate(s.body, 200),
    order: s.order,
    ...(s.ctaLabel !== undefined ? { ctaLabel: s.ctaLabel } : {}),
    ...(s.ctaUrl !== undefined ? { ctaUrl: s.ctaUrl } : {}),
    ...(s.imageUrl !== undefined ? { imageUrl: s.imageUrl } : {}),
    ...(s.imageAlt !== undefined ? { imageAlt: s.imageAlt } : {}),
    ...(s.videoUrl !== undefined ? { videoUrl: s.videoUrl } : {}),
    metadata: { ...s.metadata },
    hasCta: s.ctaLabel !== undefined && s.ctaUrl !== undefined,
    hasMedia: s.imageUrl !== undefined || s.videoUrl !== undefined,
  }
}

export interface StaticPageView {
  id: string
  pageNumber: string
  slug: string
  title: string
  titlePreview: string
  excerpt: string
  excerptPreview: string
  content: string
  contentWordCount: number
  readingTimeLabel: string
  status: StaticPageStatus
  statusLabel: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  template: StaticPageTemplate
  templateLabel: string
  sections: StaticPageSectionView[]
  sectionCount: number
  authorEmail: string
  viewCount: number
  shareCount: number
  engagementLabel: string
  searchKeywords: string[]
  seoTitle: string
  seoDescription: string
  seoKeywords: string[]
  canonicalUrl?: string
  ogImageUrl?: string
  parentId?: string
  relatedPageIds: string[]
  availableLocales: string[]
  createdAt: string
  updatedAt: string
  createdAtLabel: string
  updatedAtLabel: string
  publishedAt?: string
  publishedAtLabel: string
  archivedAt?: string
  archivedAtLabel: string
  scheduledFor?: string
  scheduledForLabel: string
  isPublished: boolean
  isDraft: boolean
  isArchived: boolean
  hasSeo: boolean
  hasRelated: boolean
  isMultilingual: boolean
}

export function toStaticPageView(p: StaticPage): StaticPageView {
  const wc = wordCount(p.content)
  return {
    id: p.id,
    pageNumber: p.pageNumber,
    slug: p.slug,
    title: p.title,
    titlePreview: truncate(p.title, 80),
    excerpt: p.excerpt,
    excerptPreview: truncate(p.excerpt, 160),
    content: p.content,
    contentWordCount: wc,
    readingTimeLabel: `${readingTimeMinutes(p.content)} min read`,
    status: p.status,
    statusLabel: formatStatus(p.status),
    tone: statusTone(p.status),
    template: p.template,
    templateLabel: formatTemplate(p.template),
    sections: p.sections.map(toStaticPageSectionView),
    sectionCount: p.sections.length,
    authorEmail: p.authorEmail,
    viewCount: p.viewCount,
    shareCount: p.shareCount,
    engagementLabel: `${p.viewCount.toLocaleString('en-US')} views · ${p.shareCount.toLocaleString('en-US')} shares`,
    searchKeywords: [...p.searchKeywords],
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    seoKeywords: [...p.seoKeywords],
    ...(p.canonicalUrl !== undefined ? { canonicalUrl: p.canonicalUrl } : {}),
    ...(p.ogImageUrl !== undefined ? { ogImageUrl: p.ogImageUrl } : {}),
    ...(p.parentId !== undefined ? { parentId: p.parentId } : {}),
    relatedPageIds: [...p.relatedPageIds],
    availableLocales: [...p.availableLocales],
    createdAt: p.createdAt,
    updatedAt: p.updatedAt,
    createdAtLabel: formatDate(p.createdAt),
    updatedAtLabel: formatDateTime(p.updatedAt),
    ...(p.publishedAt !== undefined ? { publishedAt: p.publishedAt } : {}),
    publishedAtLabel: p.publishedAt !== undefined ? formatDateTime(p.publishedAt) : '—',
    ...(p.archivedAt !== undefined ? { archivedAt: p.archivedAt } : {}),
    archivedAtLabel: p.archivedAt !== undefined ? formatDateTime(p.archivedAt) : '—',
    ...(p.scheduledFor !== undefined ? { scheduledFor: p.scheduledFor } : {}),
    scheduledForLabel: p.scheduledFor !== undefined ? formatDateTime(p.scheduledFor) : '—',
    isPublished: p.status === 'published',
    isDraft: p.status === 'draft',
    isArchived: p.status === 'archived',
    hasSeo: p.seoTitle.length > 0 && p.seoDescription.length > 0,
    hasRelated: p.relatedPageIds.length > 0,
    isMultilingual: p.availableLocales.length > 1,
  }
}

export interface StaticPageAnalyticsView {
  total: number
  published: number
  draft: number
  archived: number
  totalViews: number
  totalShares: number
  totalSections: number
  topViewed: StaticPageView[]
  byTemplate: { template: StaticPageTemplate; label: string; count: number }[]
  byStatus: { status: StaticPageStatus; label: string; count: number; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }[]
  summary: string
  tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral'
  shareRate: number
  shareRateLabel: string
  avgSectionsPerPage: number
  avgSectionsLabel: string
}

export function buildStaticPageAnalytics(pages: StaticPageView[]): StaticPageAnalyticsView {
  const total = pages.length
  const published = pages.filter((p) => p.status === 'published').length
  const draft = pages.filter((p) => p.status === 'draft').length
  const archived = pages.filter((p) => p.status === 'archived').length
  const totalViews = pages.reduce((s, p) => s + p.viewCount, 0)
  const totalShares = pages.reduce((s, p) => s + p.shareCount, 0)
  const totalSections = pages.reduce((s, p) => s + p.sectionCount, 0)
  const shareRate = totalViews > 0 ? totalShares / totalViews : 0
  const tone: StaticPageAnalyticsView['tone'] = published > 0 ? 'success' : draft > 0 ? 'warning' : 'neutral'
  const byTemplate: StaticPageAnalyticsView['byTemplate'] = []
  const templates: StaticPageTemplate[] = ['about', 'contact', 'terms', 'privacy', 'cookies', 'accessibility', 'shipping', 'returns', 'payment', 'warranty', 'careers', 'press', 'stores', 'sustainability', 'loyalty', 'gift_cards', 'size_guide', 'custom']
  for (const t of templates) byTemplate.push({ template: t, label: formatTemplate(t), count: pages.filter((p) => p.template === t).length })
  const byStatus: StaticPageAnalyticsView['byStatus'] = [
    { status: 'published', label: 'Published', count: published, tone: 'success' },
    { status: 'draft', label: 'Draft', count: draft, tone: 'warning' },
    { status: 'archived', label: 'Archived', count: archived, tone: 'neutral' },
  ]
  const summary = `${total} pages · ${published} published · ${totalViews.toLocaleString('en-US')} views · ${formatPercent(shareRate)} share rate`
  return {
    total, published, draft, archived, totalViews, totalShares, totalSections,
    topViewed: pages.slice().sort((a, b) => b.viewCount - a.viewCount).slice(0, 5),
    byTemplate, byStatus, summary, tone, shareRate, shareRateLabel: formatPercent(shareRate),
    avgSectionsPerPage: total > 0 ? totalSections / total : 0,
    avgSectionsLabel: total > 0 ? (totalSections / total).toFixed(1) : '0.0',
  }
}

export function filterPagesByStatus(pages: StaticPageView[], status: StaticPageStatus | 'all'): StaticPageView[] {
  if (status === 'all') return pages
  return pages.filter((p) => p.status === status)
}

export function filterPagesByTemplate(pages: StaticPageView[], template: StaticPageTemplate | 'all'): StaticPageView[] {
  if (template === 'all') return pages
  return pages.filter((p) => p.template === template)
}

export function pageStatusOptions(): { value: StaticPageStatus; label: string }[] {
  return [
    { value: 'draft', label: 'Draft' },
    { value: 'published', label: 'Published' },
    { value: 'archived', label: 'Archived' },
  ]
}

export function pageTemplateOptions(): { value: StaticPageTemplate; label: string }[] {
  return [
    { value: 'about', label: 'About' },
    { value: 'contact', label: 'Contact' },
    { value: 'terms', label: 'Terms' },
    { value: 'privacy', label: 'Privacy' },
    { value: 'cookies', label: 'Cookies' },
    { value: 'accessibility', label: 'Accessibility' },
    { value: 'shipping', label: 'Shipping' },
    { value: 'returns', label: 'Returns' },
    { value: 'payment', label: 'Payment' },
    { value: 'warranty', label: 'Warranty' },
    { value: 'careers', label: 'Careers' },
    { value: 'press', label: 'Press' },
    { value: 'stores', label: 'Stores' },
    { value: 'sustainability', label: 'Sustainability' },
    { value: 'loyalty', label: 'Loyalty' },
    { value: 'gift_cards', label: 'Gift Cards' },
    { value: 'size_guide', label: 'Size Guide' },
    { value: 'custom', label: 'Custom' },
  ]
}
