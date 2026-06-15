import { PAGES_CONFIG } from './pages-config'
import { ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError } from './pages-errors'
import { isValidEmail, isValidLocale, isValidSectionType, isValidSlug, isValidStatus, isValidTemplate, nowIso, sortSections, searchMatch } from './pages-helpers'
import {
  appendPagesAudit,
  getStaticPageById,
  getStaticPageBySlug,
  listAllStaticPages,
  listPublishedStaticPages,
  listStaticPagesByParent,
  nextStaticPageSequence,
} from './pages-store'
import type { CreateStaticPageInput, StaticPage, StaticPageSection, StaticPageStore, UpdateStaticPageInput } from './pages-types'

const allowedTransitions: Record<string, string[]> = {
  draft: ['published', 'archived'],
  published: ['draft', 'archived'],
  archived: ['draft'],
}

function validateSection(section: StaticPageSection, index: number): void {
  if (!isValidSectionType(section.type)) throw new ValidationError(`Section ${index}: invalid type`, 'sections')
  if (!section.title || section.title.trim().length === 0) throw new ValidationError(`Section ${index}: title required`, 'sections')
  if (section.title.length > PAGES_CONFIG.maxSectionsTitleLength) throw new ValidationError(`Section ${index}: title too long`, 'sections')
  if (section.body.length > PAGES_CONFIG.maxSectionBodyLength) throw new ValidationError(`Section ${index}: body too long`, 'sections')
  if (section.ctaLabel !== undefined && section.ctaUrl === undefined) throw new ValidationError(`Section ${index}: ctaUrl required when ctaLabel set`, 'sections')
}

export function createStaticPage(store: StaticPageStore, input: CreateStaticPageInput): StaticPage {
  if (!input.slug) throw new ValidationError('Slug is required', 'slug')
  if (!isValidSlug(input.slug)) throw new ValidationError('Slug must be lowercase alphanumeric with hyphens', 'slug')
  if (input.slug.length > PAGES_CONFIG.maxSlugLength) throw new ValidationError('Slug too long', 'slug')
  if (!input.title || input.title.trim().length === 0) throw new ValidationError('Title is required', 'title')
  if (input.title.length > PAGES_CONFIG.maxTitleLength) throw new ValidationError('Title too long', 'title')
  if (!input.excerpt) throw new ValidationError('Excerpt is required', 'excerpt')
  if (input.excerpt.length > PAGES_CONFIG.maxExcerptLength) throw new ValidationError('Excerpt too long', 'excerpt')
  if (!input.content) throw new ValidationError('Content is required', 'content')
  if (input.content.length > PAGES_CONFIG.maxContentLength) throw new ValidationError('Content too long', 'content')
  if (!isValidTemplate(input.template)) throw new ValidationError(`Invalid template: ${input.template}`, 'template')
  if (!isValidEmail(input.authorEmail)) throw new ValidationError('Invalid author email', 'authorEmail')
  if (getStaticPageBySlug(store, input.slug)) throw new ConflictError(`Slug '${input.slug}' already exists`, 'slug')
  const sections = input.sections ?? []
  if (sections.length > PAGES_CONFIG.maxSectionsPerPage) throw new ValidationError('Too many sections', 'sections')
  sections.forEach(validateSection)
  const searchKeywords = input.searchKeywords ?? []
  if (searchKeywords.length > PAGES_CONFIG.maxSearchKeywords) throw new ValidationError('Too many search keywords', 'searchKeywords')
  const seoKeywords = input.seoKeywords ?? []
  if (seoKeywords.length > PAGES_CONFIG.maxSeoKeywords) throw new ValidationError('Too many SEO keywords', 'seoKeywords')
  const relatedPageIds = input.relatedPageIds ?? []
  if (relatedPageIds.length > PAGES_CONFIG.maxRelatedPages) throw new ValidationError('Too many related pages', 'relatedPageIds')
  for (const rid of relatedPageIds) {
    if (!getStaticPageById(store, rid)) throw new NotFoundError('StaticPage', rid)
  }
  if (input.parentId !== undefined) {
    if (!getStaticPageById(store, input.parentId)) throw new NotFoundError('StaticPage', input.parentId)
  }
  const availableLocales = input.availableLocales ?? ['en']
  for (const l of availableLocales) if (!isValidLocale(l)) throw new ValidationError(`Invalid locale: ${l}`, 'availableLocales')
  const status = input.status ?? 'draft'
  if (!isValidStatus(status)) throw new ValidationError(`Invalid status: ${status}`, 'status')
  if (input.scheduledFor !== undefined && new Date(input.scheduledFor).getTime() <= Date.now()) throw new ValidationError('scheduledFor must be in the future', 'scheduledFor')
  if (input.seoTitle !== undefined && input.seoTitle.length > PAGES_CONFIG.maxSeoTitleLength) throw new ValidationError('SEO title too long', 'seoTitle')
  if (input.seoDescription !== undefined && input.seoDescription.length > PAGES_CONFIG.maxSeoDescriptionLength) throw new ValidationError('SEO description too long', 'seoDescription')

  const seq = nextStaticPageSequence(store)
  const p: StaticPage = {
    id: `page_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    pageNumber: `PGE-${seq.toString().padStart(6, '0')}`,
    slug: input.slug,
    title: input.title,
    excerpt: input.excerpt,
    content: input.content,
    status,
    template: input.template,
    sections: sortSections(sections),
    authorEmail: input.authorEmail,
    viewCount: 0,
    shareCount: 0,
    searchKeywords,
    seoTitle: input.seoTitle ?? input.title,
    seoDescription: input.seoDescription ?? input.excerpt,
    seoKeywords,
    relatedPageIds,
    availableLocales,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...(input.canonicalUrl !== undefined ? { canonicalUrl: input.canonicalUrl } : {}),
    ...(input.ogImageUrl !== undefined ? { ogImageUrl: input.ogImageUrl } : {}),
    ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
    ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
    ...(status === 'published' ? { publishedAt: nowIso() } : {}),
  }
  store.pages.set(p.id, p)
  appendPagesAudit(store, 'pages.page_created', { id: p.id, slug: p.slug, status: p.status })
  return p
}

export function updateStaticPage(store: StaticPageStore, id: string, input: UpdateStaticPageInput): StaticPage {
  const existing = getStaticPageById(store, id)
  if (!existing) throw new NotFoundError('StaticPage', id)
  if (input.slug !== undefined) {
    if (!isValidSlug(input.slug)) throw new ValidationError('Slug invalid', 'slug')
    if (input.slug !== existing.slug) {
      const dup = getStaticPageBySlug(store, input.slug)
      if (dup) throw new ConflictError(`Slug '${input.slug}' already exists`, 'slug')
    }
  }
  if (input.title !== undefined && input.title.trim().length === 0) throw new ValidationError('Title cannot be empty', 'title')
  if (input.title !== undefined && input.title.length > PAGES_CONFIG.maxTitleLength) throw new ValidationError('Title too long', 'title')
  if (input.excerpt !== undefined && input.excerpt.length > PAGES_CONFIG.maxExcerptLength) throw new ValidationError('Excerpt too long', 'excerpt')
  if (input.content !== undefined && input.content.length > PAGES_CONFIG.maxContentLength) throw new ValidationError('Content too long', 'content')
  if (input.template !== undefined && !isValidTemplate(input.template)) throw new ValidationError('Invalid template', 'template')
  if (input.sections !== undefined) {
    if (input.sections.length > PAGES_CONFIG.maxSectionsPerPage) throw new ValidationError('Too many sections', 'sections')
    input.sections.forEach(validateSection)
  }
  if (input.searchKeywords !== undefined && input.searchKeywords.length > PAGES_CONFIG.maxSearchKeywords) throw new ValidationError('Too many search keywords', 'searchKeywords')
  if (input.seoKeywords !== undefined && input.seoKeywords.length > PAGES_CONFIG.maxSeoKeywords) throw new ValidationError('Too many SEO keywords', 'seoKeywords')
  if (input.relatedPageIds !== undefined) {
    if (input.relatedPageIds.length > PAGES_CONFIG.maxRelatedPages) throw new ValidationError('Too many related pages', 'relatedPageIds')
    for (const rid of input.relatedPageIds) {
      if (rid === id) throw new ValidationError('Page cannot relate to itself', 'relatedPageIds')
      if (!getStaticPageById(store, rid)) throw new NotFoundError('StaticPage', rid)
    }
  }
  if (input.parentId !== undefined && input.parentId !== existing.parentId) {
    if (input.parentId === id) throw new ValidationError('Page cannot be its own parent', 'parentId')
    if (!getStaticPageById(store, input.parentId)) throw new NotFoundError('StaticPage', input.parentId)
  }
  if (input.availableLocales !== undefined) {
    for (const l of input.availableLocales) if (!isValidLocale(l)) throw new ValidationError(`Invalid locale: ${l}`, 'availableLocales')
  }
  if (input.scheduledFor !== undefined && new Date(input.scheduledFor).getTime() <= Date.now()) throw new ValidationError('scheduledFor must be in the future', 'scheduledFor')
  if (input.seoTitle !== undefined && input.seoTitle.length > PAGES_CONFIG.maxSeoTitleLength) throw new ValidationError('SEO title too long', 'seoTitle')
  if (input.seoDescription !== undefined && input.seoDescription.length > PAGES_CONFIG.maxSeoDescriptionLength) throw new ValidationError('SEO description too long', 'seoDescription')

  const updated: StaticPage = {
    ...existing,
    ...(input.slug !== undefined ? { slug: input.slug } : {}),
    ...(input.title !== undefined ? { title: input.title } : {}),
    ...(input.excerpt !== undefined ? { excerpt: input.excerpt } : {}),
    ...(input.content !== undefined ? { content: input.content } : {}),
    ...(input.template !== undefined ? { template: input.template } : {}),
    ...(input.sections !== undefined ? { sections: sortSections(input.sections) } : {}),
    ...(input.searchKeywords !== undefined ? { searchKeywords: input.searchKeywords } : {}),
    ...(input.seoTitle !== undefined ? { seoTitle: input.seoTitle } : {}),
    ...(input.seoDescription !== undefined ? { seoDescription: input.seoDescription } : {}),
    ...(input.seoKeywords !== undefined ? { seoKeywords: input.seoKeywords } : {}),
    ...(input.canonicalUrl !== undefined ? { canonicalUrl: input.canonicalUrl } : {}),
    ...(input.ogImageUrl !== undefined ? { ogImageUrl: input.ogImageUrl } : {}),
    ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
    ...(input.relatedPageIds !== undefined ? { relatedPageIds: input.relatedPageIds } : {}),
    ...(input.availableLocales !== undefined ? { availableLocales: input.availableLocales } : {}),
    ...(input.scheduledFor !== undefined ? { scheduledFor: input.scheduledFor } : {}),
    updatedAt: nowIso(),
  }
  store.pages.set(id, updated)
  appendPagesAudit(store, 'pages.page_updated', { id })
  return updated
}

export function deleteStaticPage(store: StaticPageStore, id: string): void {
  const existing = getStaticPageById(store, id)
  if (!existing) throw new NotFoundError('StaticPage', id)
  const children = listStaticPagesByParent(store, id)
  if (children.length > 0) throw new ConflictError(`Cannot delete page with ${children.length} children`, 'id')
  store.pages.delete(id)
  appendPagesAudit(store, 'pages.page_deleted', { id, slug: existing.slug })
}

function transitionStatus(store: StaticPageStore, id: string, to: 'draft' | 'published' | 'archived'): StaticPage {
  const existing = getStaticPageById(store, id)
  if (!existing) throw new NotFoundError('StaticPage', id)
  if (!allowedTransitions[existing.status]?.includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const updated: StaticPage = {
    ...existing,
    status: to,
    updatedAt: nowIso(),
    ...(to === 'published' && existing.publishedAt === undefined ? { publishedAt: nowIso() } : {}),
    ...(to === 'archived' ? { archivedAt: nowIso() } : {}),
  }
  store.pages.set(id, updated)
  appendPagesAudit(store, 'pages.status_changed', { id, from: existing.status, to })
  return updated
}

export function publishStaticPage(store: StaticPageStore, id: string): StaticPage { return transitionStatus(store, id, 'published') }
export function unpublishStaticPage(store: StaticPageStore, id: string): StaticPage { return transitionStatus(store, id, 'draft') }
export function archiveStaticPage(store: StaticPageStore, id: string): StaticPage { return transitionStatus(store, id, 'archived') }

export function trackStaticPageView(store: StaticPageStore, id: string): StaticPage {
  const existing = getStaticPageById(store, id)
  if (!existing) throw new NotFoundError('StaticPage', id)
  const updated: StaticPage = { ...existing, viewCount: existing.viewCount + 1, updatedAt: nowIso() }
  store.pages.set(id, updated)
  return updated
}

export function trackStaticPageShare(store: StaticPageStore, id: string): StaticPage {
  const existing = getStaticPageById(store, id)
  if (!existing) throw new NotFoundError('StaticPage', id)
  const updated: StaticPage = { ...existing, shareCount: existing.shareCount + 1, updatedAt: nowIso() }
  store.pages.set(id, updated)
  return updated
}

export function searchStaticPages(store: StaticPageStore, term: string, includeUnpublished: boolean = false): { page: StaticPage; match: boolean }[] {
  const pages = includeUnpublished ? listAllStaticPages(store) : listPublishedStaticPages(store)
  return pages.filter((p) => searchMatch(p, term)).map((page) => ({ page, match: true }))
}

export function getPagesStats(store: StaticPageStore): {
  total: number
  published: number
  draft: number
  archived: number
  totalViews: number
  totalShares: number
  totalSections: number
  topViewed: StaticPage[]
  byTemplate: { template: string; count: number }[]
} {
  const all = listAllStaticPages(store)
  const totalSections = all.reduce((s, p) => s + p.sections.length, 0)
  const byTemplate: { template: string; count: number }[] = []
  for (const t of PAGES_CONFIG.templates) byTemplate.push({ template: t, count: all.filter((p) => p.template === t).length })
  return {
    total: all.length,
    published: all.filter((p) => p.status === 'published').length,
    draft: all.filter((p) => p.status === 'draft').length,
    archived: all.filter((p) => p.status === 'archived').length,
    totalViews: all.reduce((s, p) => s + p.viewCount, 0),
    totalShares: all.reduce((s, p) => s + p.shareCount, 0),
    totalSections,
    topViewed: listAllStaticPages(store).slice().sort((a, b) => b.viewCount - a.viewCount).slice(0, 5),
    byTemplate,
  }
}
