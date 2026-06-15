import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { NotFoundError, ValidationError } from './recommendation-errors'
import { isValidCrossSellRule, nowIso } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import { getProductBySku, getCrossSellById, listCrossSellBySourceSku, listCrossSellSuggestions, nextCrossSellSequence } from './recommendation-store'
import type {
  CrossSellSuggestion,
  CreateCrossSellInput,
  RecommendationStore,
  UpdateCrossSellInput,
} from './recommendation-types'

export function createCrossSellSuggestion(
  store: RecommendationStore,
  input: CreateCrossSellInput,
): CrossSellSuggestion {
  if (!isValidCrossSellRule(input.rule)) throw new ValidationError(`Invalid cross-sell rule: ${input.rule}`, 'rule')
  if (!input.sourceSku || input.sourceSku.trim().length === 0) throw new ValidationError('Source SKU is required', 'sourceSku')
  if (!input.targetSku || input.targetSku.trim().length === 0) throw new ValidationError('Target SKU is required', 'targetSku')
  if (input.sourceSku === input.targetSku) throw new ValidationError('Source and target SKU must differ', 'targetSku')
  if (!getProductBySku(store, input.sourceSku)) throw new NotFoundError('Source product', input.sourceSku)
  if (!getProductBySku(store, input.targetSku)) throw new NotFoundError('Target product', input.targetSku)
  if (input.confidence !== undefined && (input.confidence < 0 || input.confidence > 1)) {
    throw new ValidationError('Confidence must be between 0 and 1', 'confidence')
  }

  for (const existing of store.crossSellSuggestions.values()) {
    if (existing.sourceSku === input.sourceSku && existing.targetSku === input.targetSku && existing.rule === input.rule) {
      throw new ValidationError(`Cross-sell suggestion already exists for ${input.sourceSku} -> ${input.targetSku} (${input.rule})`, 'targetSku')
    }
  }

  const now = nowIso()
  const seq = nextCrossSellSequence(store)
  const suggestion: CrossSellSuggestion = {
    id: `cs_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    suggestionNumber: `CS-${seq.toString().padStart(6, '0')}`,
    rule: input.rule,
    sourceSku: input.sourceSku,
    targetSku: input.targetSku,
    confidence: input.confidence ?? RECOMMENDATION_CONFIG.defaultConfidenceFallback,
    coOccurrenceCount: input.coOccurrenceCount ?? 0,
    totalOrders: input.totalOrders ?? 0,
    conversionRate: input.conversionRate ?? RECOMMENDATION_CONFIG.defaultConversionRateFallback,
    active: true,
    priority: input.priority ?? 100,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    createdAt: now,
    updatedAt: now,
  }
  store.crossSellSuggestions.set(suggestion.id, suggestion)
  appendEvent(store, 'cross_sell.created', { id: suggestion.id, rule: suggestion.rule, source: suggestion.sourceSku, target: suggestion.targetSku })
  return suggestion
}

export function updateCrossSellSuggestion(
  store: RecommendationStore,
  id: string,
  input: UpdateCrossSellInput,
): CrossSellSuggestion {
  const existing = getCrossSellById(store, id)
  if (!existing) throw new NotFoundError('Cross-sell suggestion', id)
  if (input.confidence !== undefined && (input.confidence < 0 || input.confidence > 1)) {
    throw new ValidationError('Confidence must be between 0 and 1', 'confidence')
  }

  const updated: CrossSellSuggestion = {
    ...existing,
    ...(input.confidence !== undefined ? { confidence: input.confidence } : {}),
    ...(input.coOccurrenceCount !== undefined ? { coOccurrenceCount: input.coOccurrenceCount } : {}),
    ...(input.totalOrders !== undefined ? { totalOrders: input.totalOrders } : {}),
    ...(input.conversionRate !== undefined ? { conversionRate: input.conversionRate } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    updatedAt: nowIso(),
  }
  store.crossSellSuggestions.set(id, updated)
  appendEvent(store, 'cross_sell.updated', { id, fields: Object.keys(input) })
  return updated
}

export function deactivateCrossSell(store: RecommendationStore, id: string): CrossSellSuggestion {
  const existing = getCrossSellById(store, id)
  if (!existing) throw new NotFoundError('Cross-sell suggestion', id)
  const updated: CrossSellSuggestion = { ...existing, active: false, updatedAt: nowIso() }
  store.crossSellSuggestions.set(id, updated)
  appendEvent(store, 'cross_sell.deactivated', { id, source: existing.sourceSku, target: existing.targetSku })
  return updated
}

export function getCrossSell(store: RecommendationStore, id: string): CrossSellSuggestion {
  const s = getCrossSellById(store, id)
  if (!s) throw new NotFoundError('Cross-sell suggestion', id)
  return s
}

export function listActiveCrossSell(store: RecommendationStore): CrossSellSuggestion[] {
  return listCrossSellSuggestions(store, false)
}

export function listAllCrossSell(store: RecommendationStore): CrossSellSuggestion[] {
  return listCrossSellSuggestions(store, true)
}

export function suggestCrossSellForSku(
  store: RecommendationStore,
  sourceSku: string,
  limit: number = 5,
): CrossSellSuggestion[] {
  const direct = listCrossSellBySourceSku(store, sourceSku)
    .filter((s) => s.active && s.confidence >= RECOMMENDATION_CONFIG.defaultCrossSellConfidenceThreshold)
    .slice(0, limit)

  if (direct.length >= limit) return direct
  const source = getProductBySku(store, sourceSku)
  if (!source) return direct

  const complementary = listActiveCrossSell(store)
    .filter((s) => s.sourceSku !== sourceSku)
    .filter((s) => {
      const target = getProductBySku(store, s.targetSku)
      return target !== undefined && target.category === source.category
    })
    .filter((s) => !direct.includes(s))
    .slice(0, limit - direct.length)

  return [...direct, ...complementary]
}

export function incrementCrossSellStats(
  store: RecommendationStore,
  sourceSku: string,
  targetSku: string,
  converted: boolean,
): CrossSellSuggestion | null {
  let target: CrossSellSuggestion | null = null
  for (const s of store.crossSellSuggestions.values()) {
    if (s.sourceSku === sourceSku && s.targetSku === targetSku && s.active) {
      target = s
      break
    }
  }
  if (!target) return null
  const newTotalOrders = target.totalOrders + 1
  const newConversions = converted ? Math.round(target.totalOrders * target.conversionRate) + 1 : Math.round(target.totalOrders * target.conversionRate)
  const updated: CrossSellSuggestion = {
    ...target,
    coOccurrenceCount: target.coOccurrenceCount + 1,
    totalOrders: newTotalOrders,
    conversionRate: newTotalOrders === 0 ? target.conversionRate : newConversions / newTotalOrders,
    updatedAt: nowIso(),
  }
  store.crossSellSuggestions.set(updated.id, updated)
  return updated
}
