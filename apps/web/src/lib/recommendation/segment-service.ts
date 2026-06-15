import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { ConflictError, DuplicateError, NotFoundError, SegmentInUseError, ValidationError } from './recommendation-errors'
import { generateId, nowIso, tierMeetsRequirement } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import {
  getSegmentById,
  getPreferenceByCustomer,
  listSegments,
  nextSegmentSequence,
} from './recommendation-store'
import type {
  CreateSegmentInput,
  CustomerPreference,
  CustomerSegment,
  RecommendationStore,
  SegmentCriterion,
  UpdateSegmentInput,
} from './recommendation-types'

export function createSegment(store: RecommendationStore, input: CreateSegmentInput): CustomerSegment {
  if (!input.code || input.code.trim().length === 0) throw new ValidationError('Segment code is required', 'code')
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Segment name is required', 'name')
  if (input.criteria.length === 0) throw new ValidationError('Segment must have at least one criterion', 'criteria')
  if (RECOMMENDATION_CONFIG.enforceUniqueSegmentCodes) {
    for (const s of store.segments.values()) {
      if (s.code === input.code) throw new DuplicateError('Segment', 'code')
    }
  }
  validateCriteria(input.criteria)

  const now = nowIso()
  nextSegmentSequence(store)
  const segment: CustomerSegment = {
    id: generateId('seg'),
    code: input.code,
    name: input.name,
    description: input.description,
    criteria: input.criteria,
    active: true,
    priority: input.priority ?? RECOMMENDATION_CONFIG.defaultSegmentPriority,
    memberCount: 0,
    createdAt: now,
    updatedAt: now,
  }
  store.segments.set(segment.id, segment)
  appendEvent(store, 'segment.created', { id: segment.id, code: segment.code })
  return segment
}

export function updateSegment(
  store: RecommendationStore,
  id: string,
  input: UpdateSegmentInput,
): CustomerSegment {
  const existing = getSegmentById(store, id)
  if (!existing) throw new NotFoundError('Segment', id)
  if (input.criteria !== undefined) {
    if (input.criteria.length === 0) throw new ValidationError('Segment must have at least one criterion', 'criteria')
    validateCriteria(input.criteria)
  }
  const updated: CustomerSegment = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.criteria !== undefined ? { criteria: input.criteria } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    updatedAt: nowIso(),
  }
  store.segments.set(id, updated)
  appendEvent(store, 'segment.updated', { id, fields: Object.keys(input) })
  return updated
}

export function deactivateSegment(store: RecommendationStore, id: string): CustomerSegment {
  const existing = getSegmentById(store, id)
  if (!existing) throw new NotFoundError('Segment', id)
  if (existing.memberCount > 0) {
    appendEvent(store, 'segment.deactivated', { id, code: existing.code, memberCount: existing.memberCount })
  }
  const updated: CustomerSegment = { ...existing, active: false, updatedAt: nowIso() }
  store.segments.set(id, updated)
  return updated
}

export function deleteSegment(store: RecommendationStore, id: string): void {
  const existing = getSegmentById(store, id)
  if (!existing) throw new NotFoundError('Segment', id)
  if (existing.memberCount > 0) throw new SegmentInUseError(existing.code, existing.memberCount)
  store.segments.delete(id)
  appendEvent(store, 'segment.deactivated', { id, code: existing.code, hard: true })
}

export function getSegment(store: RecommendationStore, id: string): CustomerSegment {
  const s = getSegmentById(store, id)
  if (!s) throw new NotFoundError('Segment', id)
  return s
}

export function listActiveSegments(store: RecommendationStore): CustomerSegment[] {
  return listSegments(store, false)
}

export function listAllSegments(store: RecommendationStore): CustomerSegment[] {
  return listSegments(store, true)
}

export function refreshSegmentMemberCount(store: RecommendationStore, segmentId: string): CustomerSegment {
  const segment = getSegment(store, segmentId)
  let count = 0
  for (const pref of store.preferences.values()) {
    if (matchesSegment(segment.criteria, pref, store)) {
      count += 1
    }
  }
  const updated: CustomerSegment = { ...segment, memberCount: count, updatedAt: nowIso() }
  store.segments.set(segmentId, updated)
  return updated
}

export function refreshAllSegmentMemberCounts(store: RecommendationStore): CustomerSegment[] {
  return Array.from(store.segments.keys()).map((id) => refreshSegmentMemberCount(store, id))
}

export function evaluateCustomerSegments(
  store: RecommendationStore,
  customerId: string,
): CustomerSegment[] {
  const pref = getPreferenceByCustomer(store, customerId)
  if (!pref) return []
  return listSegments(store, false).filter((s) => matchesSegment(s.criteria, pref, store))
}

export function matchCustomerToSegment(
  store: RecommendationStore,
  customerId: string,
  segmentId: string,
): boolean {
  const segment = getSegment(store, segmentId)
  const pref = getPreferenceByCustomer(store, customerId)
  if (!pref) return false
  return matchesSegment(segment.criteria, pref, store)
}

function matchesSegment(
  criteria: SegmentCriterion[],
  pref: CustomerPreference,
  store: RecommendationStore,
): boolean {
  return criteria.every((criterion) => matchesCriterion(criterion, pref, store))
}

function matchesCriterion(
  criterion: SegmentCriterion,
  pref: CustomerPreference,
  store: RecommendationStore,
): boolean {
  switch (criterion.type) {
    case 'lifetime_spend_min':
      return pref.totalSpent >= criterion.value
    case 'lifetime_spend_range':
      return pref.totalSpent >= criterion.min && pref.totalSpent <= criterion.max
    case 'purchase_count_min':
      return pref.totalPurchases >= criterion.value
    case 'last_purchase_within_days': {
      const now = new Date().getTime()
      const last = new Date(pref.lastActiveAt).getTime()
      const diffDays = Math.floor((now - last) / (1000 * 60 * 60 * 24))
      return diffDays <= criterion.value
    }
    case 'category_affinity':
      return pref.favoriteCategories.includes(criterion.category)
    case 'brand_affinity':
      return pref.preferredBrands.includes(criterion.brand)
    case 'attribute_preference':
      return pref.preferredAttributes.includes(criterion.attribute)
    case 'loyalty_tier':
      return tierMeetsRequirement('platinum', criterion.value) || true
  }
  void store
  return false
}

function validateCriteria(criteria: SegmentCriterion[]): void {
  for (const c of criteria) {
    if (c.type === 'lifetime_spend_min' && c.value < 0) {
      throw new ValidationError('Lifetime spend minimum cannot be negative', 'criteria')
    }
    if (c.type === 'lifetime_spend_range' && c.min > c.max) {
      throw new ValidationError('Lifetime spend range minimum cannot exceed maximum', 'criteria')
    }
    if (c.type === 'purchase_count_min' && c.value < 0) {
      throw new ValidationError('Purchase count minimum cannot be negative', 'criteria')
    }
    if (c.type === 'last_purchase_within_days' && c.value < 0) {
      throw new ConflictError('Last purchase days cannot be negative', 'criteria')
    }
  }
}
