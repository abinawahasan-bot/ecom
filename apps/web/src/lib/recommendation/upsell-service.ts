import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { NotFoundError, ValidationError } from './recommendation-errors'
import { isValidUpsellRule, nowIso } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import { getProductBySku, getUpsellById, listUpsellBySourceSku, listUpsellSuggestions, nextUpsellSequence } from './recommendation-store'
import type {
  CreateUpsellInput,
  RecommendationStore,
  UpdateUpsellInput,
  UpsellSuggestion,
} from './recommendation-types'

export function createUpsellSuggestion(
  store: RecommendationStore,
  input: CreateUpsellInput,
): UpsellSuggestion {
  if (!isValidUpsellRule(input.rule)) throw new ValidationError(`Invalid upsell rule: ${input.rule}`, 'rule')
  if (!input.sourceSku || input.sourceSku.trim().length === 0) throw new ValidationError('Source SKU is required', 'sourceSku')
  if (!input.targetSku || input.targetSku.trim().length === 0) throw new ValidationError('Target SKU is required', 'targetSku')
  if (input.sourceSku === input.targetSku) throw new ValidationError('Source and target SKU must differ', 'targetSku')
  if (!getProductBySku(store, input.sourceSku)) throw new NotFoundError('Source product', input.sourceSku)
  if (!getProductBySku(store, input.targetSku)) throw new NotFoundError('Target product', input.targetSku)
  if (input.priceDelta < RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin || input.priceDelta > RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMax) {
    throw new ValidationError(`Price delta must be between ${RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin} and ${RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMax}`, 'priceDelta')
  }
  if (!input.valueProposition || input.valueProposition.trim().length === 0) {
    throw new ValidationError('Value proposition is required', 'valueProposition')
  }

  for (const existing of store.upsellSuggestions.values()) {
    if (existing.sourceSku === input.sourceSku && existing.targetSku === input.targetSku && existing.rule === input.rule) {
      throw new ValidationError(`Upsell suggestion already exists for ${input.sourceSku} -> ${input.targetSku} (${input.rule})`, 'targetSku')
    }
  }

  const now = nowIso()
  const seq = nextUpsellSequence(store)
  const suggestion: UpsellSuggestion = {
    id: `us_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    suggestionNumber: `US-${seq.toString().padStart(6, '0')}`,
    rule: input.rule,
    sourceSku: input.sourceSku,
    targetSku: input.targetSku,
    priceDelta: input.priceDelta,
    priceDeltaCurrency: input.priceDeltaCurrency,
    valueProposition: input.valueProposition,
    additionalValue: input.additionalValue ?? input.priceDelta,
    conversionRate: input.conversionRate ?? RECOMMENDATION_CONFIG.defaultConversionRateFallback,
    active: true,
    priority: input.priority ?? 100,
    ...(input.minTier !== undefined ? { minTier: input.minTier } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    createdAt: now,
    updatedAt: now,
  }
  store.upsellSuggestions.set(suggestion.id, suggestion)
  appendEvent(store, 'upsell.created', { id: suggestion.id, rule: suggestion.rule, source: suggestion.sourceSku, target: suggestion.targetSku })
  return suggestion
}

export function updateUpsellSuggestion(
  store: RecommendationStore,
  id: string,
  input: UpdateUpsellInput,
): UpsellSuggestion {
  const existing = getUpsellById(store, id)
  if (!existing) throw new NotFoundError('Upsell suggestion', id)
  if (input.priceDelta !== undefined && (input.priceDelta < RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin || input.priceDelta > RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMax)) {
    throw new ValidationError(`Price delta must be between ${RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin} and ${RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMax}`, 'priceDelta')
  }

  const updated: UpsellSuggestion = {
    ...existing,
    ...(input.priceDelta !== undefined ? { priceDelta: input.priceDelta } : {}),
    ...(input.valueProposition !== undefined ? { valueProposition: input.valueProposition } : {}),
    ...(input.additionalValue !== undefined ? { additionalValue: input.additionalValue } : {}),
    ...(input.conversionRate !== undefined ? { conversionRate: input.conversionRate } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.minTier !== undefined ? { minTier: input.minTier } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    updatedAt: nowIso(),
  }
  store.upsellSuggestions.set(id, updated)
  appendEvent(store, 'upsell.updated', { id, fields: Object.keys(input) })
  return updated
}

export function deactivateUpsell(store: RecommendationStore, id: string): UpsellSuggestion {
  const existing = getUpsellById(store, id)
  if (!existing) throw new NotFoundError('Upsell suggestion', id)
  const updated: UpsellSuggestion = { ...existing, active: false, updatedAt: nowIso() }
  store.upsellSuggestions.set(id, updated)
  appendEvent(store, 'upsell.deactivated', { id, source: existing.sourceSku, target: existing.targetSku })
  return updated
}

export function getUpsell(store: RecommendationStore, id: string): UpsellSuggestion {
  const s = getUpsellById(store, id)
  if (!s) throw new NotFoundError('Upsell suggestion', id)
  return s
}

export function listActiveUpsell(store: RecommendationStore): UpsellSuggestion[] {
  return listUpsellSuggestions(store, false)
}

export function listAllUpsell(store: RecommendationStore): UpsellSuggestion[] {
  return listUpsellSuggestions(store, true)
}

export function suggestUpsellForSku(
  store: RecommendationStore,
  sourceSku: string,
  limit: number = 3,
): UpsellSuggestion[] {
  return listUpsellBySourceSku(store, sourceSku)
    .filter((s) => s.active)
    .slice(0, limit)
}

export function findCheapestUpsell(store: RecommendationStore, sourceSku: string): UpsellSuggestion | null {
  const list = suggestUpsellForSku(store, sourceSku, 1)
  return list[0] ?? null
}

export function findFreeShippingUpsell(store: RecommendationStore, sourceSku: string, currentTotal: number, freeShippingThreshold: number): UpsellSuggestion | null {
  if (currentTotal >= freeShippingThreshold) return null
  const source = getProductBySku(store, sourceSku)
  if (!source) return null
  const gap = freeShippingThreshold - currentTotal
  if (source.basePrice < gap) return null
  const list = listUpsellBySourceSku(store, sourceSku).filter((s) => s.active && s.rule === 'free_shipping_threshold' && s.priceDelta >= gap * 0.5)
  return list[0] ?? null
}
