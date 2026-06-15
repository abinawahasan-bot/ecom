import { FAQ_CONFIG } from './faq-config'
import {
  ConflictError,
  InvalidStateTransitionError,
  NotFoundError,
  ValidationError,
} from './faq-errors'
import {
  isValidCode,
  isValidEmail,
  isValidLocale,
  isValidStatus,
  nowIso,
} from './faq-helpers'
import {
  appendFaqAudit,
  appendFaqSearchLog,
  getFaqCategoryByCode,
  getFaqCategoryById,
  getFaqItemById,
  listAllFaqItems,
  listFaqItemsByCategory,
  listPublishedFaqItems,
  listTopFaqItemsByHelpful,
  listTopFaqItemsByViews,
  listZeroResultSearches,
  nextFaqCategorySequence,
  nextFaqItemSequence,
} from './faq-store'
import { searchMatch } from './faq-helpers'
import type {
  CreateFaqCategoryInput,
  CreateFaqItemInput,
  FaqCategory,
  FaqItem,
  FaqStore,
  UpdateFaqCategoryInput,
  UpdateFaqItemInput,
} from './faq-types'

const allowedTransitions: Record<string, string[]> = {
  draft: ['published', 'archived'],
  published: ['draft', 'archived'],
  archived: ['draft'],
}

export function createFaqCategory(store: FaqStore, input: CreateFaqCategoryInput): FaqCategory {
  if (!input.code) throw new ValidationError('Code is required', 'code')
  if (!isValidCode(input.code)) throw new ValidationError('Code must be lowercase alphanumeric / underscore', 'code')
  if (input.code.length > FAQ_CONFIG.maxCodeLength) throw new ValidationError('Code too long', 'code')
  if (!input.label) throw new ValidationError('Label is required', 'label')
  if (input.label.length > FAQ_CONFIG.maxLabelLength) throw new ValidationError('Label too long', 'label')
  if (!input.description) throw new ValidationError('Description is required', 'description')
  if (input.description.length > FAQ_CONFIG.maxDescriptionLength) throw new ValidationError('Description too long', 'description')
  if (getFaqCategoryByCode(store, input.code)) throw new ConflictError(`Code '${input.code}' already exists`, 'code')
  if (input.parentId !== undefined) {
    const parent = getFaqCategoryById(store, input.parentId)
    if (!parent) throw new NotFoundError('FaqCategory', input.parentId)
  }
  nextFaqCategorySequence(store)
  const c: FaqCategory = {
    id: `fcat_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    code: input.code,
    label: input.label,
    description: input.description,
    order: input.order ?? listAllFaqItems(store).length,
    isActive: input.isActive ?? true,
    itemCount: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
  }
  store.categories.set(c.id, c)
  appendFaqAudit(store, 'faq.category_created', { id: c.id, code: c.code })
  return c
}

export function updateFaqCategory(store: FaqStore, id: string, input: UpdateFaqCategoryInput): FaqCategory {
  const existing = getFaqCategoryById(store, id)
  if (!existing) throw new NotFoundError('FaqCategory', id)
  if (input.code !== undefined) {
    if (!isValidCode(input.code)) throw new ValidationError('Code invalid', 'code')
    if (input.code.length > FAQ_CONFIG.maxCodeLength) throw new ValidationError('Code too long', 'code')
    const dup = getFaqCategoryByCode(store, input.code)
    if (dup !== undefined && dup.id !== id) throw new ConflictError(`Code '${input.code}' already exists`, 'code')
  }
  if (input.label !== undefined && input.label.trim().length === 0) throw new ValidationError('Label cannot be empty', 'label')
  if (input.label !== undefined && input.label.length > FAQ_CONFIG.maxLabelLength) throw new ValidationError('Label too long', 'label')
  if (input.description !== undefined && input.description.length > FAQ_CONFIG.maxDescriptionLength) throw new ValidationError('Description too long', 'description')
  if (input.parentId !== undefined) {
    const parent = getFaqCategoryById(store, input.parentId)
    if (!parent) throw new NotFoundError('FaqCategory', input.parentId)
    if (input.parentId === id) throw new ValidationError('Category cannot be its own parent', 'parentId')
  }
  const updated: FaqCategory = {
    ...existing,
    ...(input.code !== undefined ? { code: input.code } : {}),
    ...(input.label !== undefined ? { label: input.label } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.parentId !== undefined ? { parentId: input.parentId } : {}),
    ...(input.order !== undefined ? { order: input.order } : {}),
    ...(input.isActive !== undefined ? { isActive: input.isActive } : {}),
    updatedAt: nowIso(),
  }
  store.categories.set(id, updated)
  appendFaqAudit(store, 'faq.category_updated', { id })
  return updated
}

export function deleteFaqCategory(store: FaqStore, id: string): void {
  const existing = getFaqCategoryById(store, id)
  if (!existing) throw new NotFoundError('FaqCategory', id)
  const items = listFaqItemsByCategory(store, id)
  if (items.length > 0) throw new ConflictError(`Cannot delete category with ${items.length} items`, 'id')
  store.categories.delete(id)
  appendFaqAudit(store, 'faq.category_deleted', { id })
}

export function createFaqItem(store: FaqStore, input: CreateFaqItemInput): FaqItem {
  if (!input.question || input.question.trim().length === 0) throw new ValidationError('Question is required', 'question')
  if (input.question.length > FAQ_CONFIG.maxQuestionLength) throw new ValidationError('Question too long', 'question')
  if (!input.answer || input.answer.trim().length === 0) throw new ValidationError('Answer is required', 'answer')
  if (input.answer.length > FAQ_CONFIG.maxAnswerLength) throw new ValidationError('Answer too long', 'answer')
  const category = getFaqCategoryById(store, input.categoryId)
  if (!category) throw new NotFoundError('FaqCategory', input.categoryId)
  if (!isValidEmail(input.authorEmail)) throw new ValidationError('Invalid author email', 'authorEmail')
  const tags = input.tags ?? []
  if (tags.length > FAQ_CONFIG.maxTagsPerItem) throw new ValidationError('Too many tags', 'tags')
  const locales = input.locales ?? [FAQ_CONFIG.defaultLocale]
  if (locales.length === 0) throw new ValidationError('At least one locale required', 'locales')
  for (const l of locales) if (!isValidLocale(l)) throw new ValidationError(`Invalid locale: ${l}`, 'locales')
  const searchKeywords = input.searchKeywords ?? []
  if (searchKeywords.length > FAQ_CONFIG.maxSearchKeywords) throw new ValidationError('Too many search keywords', 'searchKeywords')
  const relatedItemIds = input.relatedItemIds ?? []
  if (relatedItemIds.length > FAQ_CONFIG.maxRelatedItems) throw new ValidationError('Too many related items', 'relatedItemIds')
  for (const rid of relatedItemIds) {
    if (rid === undefined) continue
    if (!getFaqItemById(store, rid)) throw new NotFoundError('FaqItem', rid)
  }
  const status = input.status ?? 'draft'
  if (!isValidStatus(status)) throw new ValidationError(`Invalid status: ${status}`, 'status')

  nextFaqItemSequence(store)
  const i: FaqItem = {
    id: `fitm_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    questionNumber: `FAQ-${seq.toString().padStart(6, '0')}`,
    question: input.question.trim(),
    answer: input.answer,
    categoryId: input.categoryId,
    tags,
    status,
    locales,
    authorEmail: input.authorEmail,
    viewCount: 0,
    helpfulCount: 0,
    notHelpfulCount: 0,
    relatedItemIds,
    searchKeywords,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    ...(status === 'published' ? { publishedAt: nowIso() } : {}),
  }
  store.items.set(i.id, i)
  category.itemCount += 1
  store.categories.set(category.id, category)
  appendFaqAudit(store, 'faq.item_created', { id: i.id, status: i.status })
  return i
}

export function updateFaqItem(store: FaqStore, id: string, input: UpdateFaqItemInput): FaqItem {
  const existing = getFaqItemById(store, id)
  if (!existing) throw new NotFoundError('FaqItem', id)
  if (input.question !== undefined && input.question.trim().length === 0) throw new ValidationError('Question cannot be empty', 'question')
  if (input.question !== undefined && input.question.length > FAQ_CONFIG.maxQuestionLength) throw new ValidationError('Question too long', 'question')
  if (input.answer !== undefined && input.answer.trim().length === 0) throw new ValidationError('Answer cannot be empty', 'answer')
  if (input.answer !== undefined && input.answer.length > FAQ_CONFIG.maxAnswerLength) throw new ValidationError('Answer too long', 'answer')
  if (input.categoryId !== undefined && input.categoryId !== existing.categoryId) {
    const cat = getFaqCategoryById(store, input.categoryId)
    if (!cat) throw new NotFoundError('FaqCategory', input.categoryId)
    const old = getFaqCategoryById(store, existing.categoryId)
    if (old) { old.itemCount = Math.max(0, old.itemCount - 1); store.categories.set(old.id, old) }
    cat.itemCount += 1
    store.categories.set(cat.id, cat)
  }
  if (input.tags !== undefined && input.tags.length > FAQ_CONFIG.maxTagsPerItem) throw new ValidationError('Too many tags', 'tags')
  if (input.searchKeywords !== undefined && input.searchKeywords.length > FAQ_CONFIG.maxSearchKeywords) throw new ValidationError('Too many search keywords', 'searchKeywords')
  if (input.relatedItemIds !== undefined) {
    if (input.relatedItemIds.length > FAQ_CONFIG.maxRelatedItems) throw new ValidationError('Too many related items', 'relatedItemIds')
    for (const rid of input.relatedItemIds) {
      if (rid === undefined) continue
      if (rid === id) throw new ValidationError('Item cannot relate to itself', 'relatedItemIds')
      if (!getFaqItemById(store, rid)) throw new NotFoundError('FaqItem', rid)
    }
  }
  if (input.status !== undefined && !allowedTransitions[existing.status].includes(input.status)) {
    throw new InvalidStateTransitionError(existing.status, input.status)
  }

  const updated: FaqItem = {
    ...existing,
    ...(input.question !== undefined ? { question: input.question.trim() } : {}),
    ...(input.answer !== undefined ? { answer: input.answer } : {}),
    ...(input.categoryId !== undefined ? { categoryId: input.categoryId } : {}),
    ...(input.tags !== undefined ? { tags: input.tags } : {}),
    ...(input.locales !== undefined ? { locales: input.locales } : {}),
    ...(input.searchKeywords !== undefined ? { searchKeywords: input.searchKeywords } : {}),
    ...(input.relatedItemIds !== undefined ? { relatedItemIds: input.relatedItemIds } : {}),
    ...(input.status !== undefined ? { status: input.status } : {}),
    updatedAt: nowIso(),
    ...(input.status === 'published' && existing.publishedAt === undefined ? { publishedAt: nowIso() } : {}),
  }
  store.items.set(id, updated)
  appendFaqAudit(store, 'faq.item_updated', { id, status: updated.status })
  return updated
}

export function deleteFaqItem(store: FaqStore, id: string): void {
  const existing = getFaqItemById(store, id)
  if (!existing) throw new NotFoundError('FaqItem', id)
  store.items.delete(id)
  const cat = getFaqCategoryById(store, existing.categoryId)
  if (cat) { cat.itemCount = Math.max(0, cat.itemCount - 1); store.categories.set(cat.id, cat) }
  appendFaqAudit(store, 'faq.item_deleted', { id })
}

function transitionStatus(store: FaqStore, id: string, to: 'draft' | 'published' | 'archived'): FaqItem {
  const existing = getFaqItemById(store, id)
  if (!existing) throw new NotFoundError('FaqItem', id)
  if (!allowedTransitions[existing.status].includes(to)) throw new InvalidStateTransitionError(existing.status, to)
  const updated: FaqItem = {
    ...existing,
    status: to,
    updatedAt: nowIso(),
    ...(to === 'published' && existing.publishedAt === undefined ? { publishedAt: nowIso() } : {}),
    ...(to === 'archived' ? { archivedAt: nowIso() } : {}),
  }
  store.items.set(id, updated)
  appendFaqAudit(store, 'faq.status_changed', { id, from: existing.status, to })
  return updated
}

export function publishFaqItem(store: FaqStore, id: string): FaqItem { return transitionStatus(store, id, 'published') }
export function unpublishFaqItem(store: FaqStore, id: string): FaqItem { return transitionStatus(store, id, 'draft') }
export function archiveFaqItem(store: FaqStore, id: string): FaqItem { return transitionStatus(store, id, 'archived') }

export function trackFaqView(store: FaqStore, id: string): FaqItem {
  const existing = getFaqItemById(store, id)
  if (!existing) throw new NotFoundError('FaqItem', id)
  const updated: FaqItem = { ...existing, viewCount: existing.viewCount + 1, updatedAt: nowIso() }
  store.items.set(id, updated)
  return updated
}

export function voteFaqHelpful(store: FaqStore, id: string, helpful: boolean): FaqItem {
  const existing = getFaqItemById(store, id)
  if (!existing) throw new NotFoundError('FaqItem', id)
  const updated: FaqItem = {
    ...existing,
    helpfulCount: helpful ? existing.helpfulCount + 1 : existing.helpfulCount,
    notHelpfulCount: helpful ? existing.notHelpfulCount : existing.notHelpfulCount + 1,
    updatedAt: nowIso(),
  }
  store.items.set(id, updated)
  return updated
}

export function searchFaqItems(store: FaqStore, term: string, includeUnpublished: boolean = false): { item: FaqItem; match: boolean }[] {
  const items = includeUnpublished ? listAllFaqItems(store) : listPublishedFaqItems(store)
  const matches = items.filter((i) => searchMatch(i, term))
  appendFaqSearchLog(store, { term, resultCount: matches.length })
  return matches.map((item) => ({ item, match: true }))
}

export function getFaqStats(store: FaqStore): {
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
  topViewed: FaqItem[]
  topHelpful: FaqItem[]
  zeroResultSearches: { term: string; count: number }[]
} {
  const all = listAllFaqItems(store)
  const cats = Array.from(store.categories.values())
  const totalHelpful = all.reduce((s, i) => s + i.helpfulCount, 0)
  const totalNotHelpful = all.reduce((s, i) => s + i.notHelpfulCount, 0)
  const totalVotes = totalHelpful + totalNotHelpful
  return {
    totalItems: all.length,
    published: all.filter((i) => i.status === 'published').length,
    draft: all.filter((i) => i.status === 'draft').length,
    archived: all.filter((i) => i.status === 'archived').length,
    totalCategories: cats.length,
    activeCategories: cats.filter((c) => c.isActive).length,
    totalViews: all.reduce((s, i) => s + i.viewCount, 0),
    totalHelpful,
    totalNotHelpful,
    helpfulRate: totalVotes > 0 ? totalHelpful / totalVotes : 0,
    topViewed: listTopFaqItemsByViews(store, 5),
    topHelpful: listTopFaqItemsByHelpful(store, 5),
    zeroResultSearches: listZeroResultSearches(store, 5),
  }
}
