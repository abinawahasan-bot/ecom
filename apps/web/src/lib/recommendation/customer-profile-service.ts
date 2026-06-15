import { NotFoundError, ValidationError } from './recommendation-errors'
import { defaultWeightForType, generateId, nowIso } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import {
  getPreferenceByCustomer,
  listAllPreferences,
  listInteractionsByCustomer,
} from './recommendation-store'
import type {
  CustomerInteraction,
  CustomerPreference,
  RecordInteractionInput,
  RecommendationStore,
  UpsertPreferenceInput,
} from './recommendation-types'

export function recordInteraction(
  store: RecommendationStore,
  input: RecordInteractionInput,
): CustomerInteraction {
  if (!input.customerId || input.customerId.trim().length === 0) {
    throw new ValidationError('Customer ID is required', 'customerId')
  }
  if (!input.sku || input.sku.trim().length === 0) {
    throw new ValidationError('SKU is required', 'sku')
  }

  const now = nowIso()
  const interaction: CustomerInteraction = {
    id: generateId('ci'),
    customerId: input.customerId,
    ...(input.sessionId !== undefined ? { sessionId: input.sessionId } : {}),
    sku: input.sku,
    type: input.type,
    weight: input.weight ?? defaultWeightForType(input.type),
    context: input.context,
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    occurredAt: now,
  }
  store.interactions.set(interaction.id, interaction)
  appendEvent(store, 'interaction.recorded', { id: interaction.id, customerId: interaction.customerId, sku: interaction.sku, type: interaction.type })
  return interaction
}

export function bulkRecordInteractions(
  store: RecommendationStore,
  inputs: RecordInteractionInput[],
): CustomerInteraction[] {
  return inputs.map((i) => recordInteraction(store, i))
}

export function listCustomerHistory(store: RecommendationStore, customerId: string): CustomerInteraction[] {
  return listInteractionsByCustomer(store, customerId)
}

export function getRecentInteractions(
  store: RecommendationStore,
  customerId: string,
  limit: number,
): CustomerInteraction[] {
  return listInteractionsByCustomer(store, customerId).slice(0, limit)
}

export function getPurchaseHistory(store: RecommendationStore, customerId: string): CustomerInteraction[] {
  return listInteractionsByCustomer(store, customerId).filter((i) => i.type === 'purchase')
}

export function getViewHistory(store: RecommendationStore, customerId: string): CustomerInteraction[] {
  return listInteractionsByCustomer(store, customerId).filter((i) => i.type === 'view')
}

export function getMostViewedSkus(store: RecommendationStore, customerId: string, limit: number = 5): { sku: string; count: number }[] {
  const counts = new Map<string, number>()
  for (const i of listInteractionsByCustomer(store, customerId)) {
    if (i.type === 'view' || i.type === 'add_to_cart') {
      counts.set(i.sku, (counts.get(i.sku) ?? 0) + 1)
    }
  }
  return Array.from(counts.entries())
    .map(([sku, count]) => ({ sku, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, limit)
}

export function upsertPreference(
  store: RecommendationStore,
  input: UpsertPreferenceInput,
): CustomerPreference {
  if (!input.customerId || input.customerId.trim().length === 0) {
    throw new ValidationError('Customer ID is required', 'customerId')
  }

  const now = nowIso()
  const existing = getPreferenceByCustomer(store, input.customerId)

  if (existing) {
    const updated: CustomerPreference = {
      ...existing,
      ...(input.favoriteCategories !== undefined ? { favoriteCategories: input.favoriteCategories } : {}),
      ...(input.preferredBrands !== undefined ? { preferredBrands: input.preferredBrands } : {}),
      ...(input.preferredAttributes !== undefined ? { preferredAttributes: input.preferredAttributes } : {}),
      ...(input.priceRangeMin !== undefined ? { priceRangeMin: input.priceRangeMin } : {}),
      ...(input.priceRangeMax !== undefined ? { priceRangeMax: input.priceRangeMax } : {}),
      ...(input.preferredCurrency !== undefined ? { preferredCurrency: input.preferredCurrency } : {}),
      ...(input.optedInPersonalization !== undefined ? { optedInPersonalization: input.optedInPersonalization } : {}),
      updatedAt: now,
    }
    store.preferences.set(input.customerId, updated)
    appendEvent(store, 'preference.upserted', { customerId: input.customerId, mode: 'update' })
    return updated
  }

  const pref: CustomerPreference = {
    customerId: input.customerId,
    favoriteCategories: input.favoriteCategories ?? [],
    preferredBrands: input.preferredBrands ?? [],
    preferredAttributes: input.preferredAttributes ?? [],
    priceRangeMin: input.priceRangeMin ?? 0,
    priceRangeMax: input.priceRangeMax ?? 10000,
    preferredCurrency: input.preferredCurrency ?? 'USD',
    totalPurchases: 0,
    totalSpent: 0,
    lastActiveAt: now,
    segmentIds: [],
    optedInPersonalization: input.optedInPersonalization ?? true,
    createdAt: now,
    updatedAt: now,
  }
  store.preferences.set(pref.customerId, pref)
  appendEvent(store, 'preference.upserted', { customerId: input.customerId, mode: 'create' })
  return pref
}

export function recordPurchaseStats(
  store: RecommendationStore,
  customerId: string,
  amountSpent: number,
): CustomerPreference {
  const existing = getPreferenceByCustomer(store, customerId)
  if (!existing) {
    const created = upsertPreference(store, { customerId, optedInPersonalization: true })
    const updated: CustomerPreference = {
      ...created,
      totalPurchases: 1,
      totalSpent: amountSpent,
      lastActiveAt: nowIso(),
      updatedAt: nowIso(),
    }
    store.preferences.set(customerId, updated)
    return updated
  }
  const updated: CustomerPreference = {
    ...existing,
    totalPurchases: existing.totalPurchases + 1,
    totalSpent: existing.totalSpent + amountSpent,
    lastActiveAt: nowIso(),
    updatedAt: nowIso(),
  }
  store.preferences.set(customerId, updated)
  return updated
}

export function getPreference(store: RecommendationStore, customerId: string): CustomerPreference {
  const pref = getPreferenceByCustomer(store, customerId)
  if (!pref) throw new NotFoundError('Customer preference', customerId)
  return pref
}

export function listAllCustomerPreferences(store: RecommendationStore): CustomerPreference[] {
  return listAllPreferences(store)
}

export function attachSegmentToCustomer(
  store: RecommendationStore,
  customerId: string,
  segmentId: string,
): CustomerPreference {
  const pref = upsertPreference(store, { customerId, optedInPersonalization: true })
  if (pref.segmentIds.includes(segmentId)) return pref
  const updated: CustomerPreference = {
    ...pref,
    segmentIds: [...pref.segmentIds, segmentId],
    updatedAt: nowIso(),
  }
  store.preferences.set(customerId, updated)
  return updated
}

export function detachSegmentFromCustomer(
  store: RecommendationStore,
  customerId: string,
  segmentId: string,
): CustomerPreference {
  const pref = getPreference(store, customerId)
  const updated: CustomerPreference = {
    ...pref,
    segmentIds: pref.segmentIds.filter((s) => s !== segmentId),
    updatedAt: nowIso(),
  }
  store.preferences.set(customerId, updated)
  return updated
}
