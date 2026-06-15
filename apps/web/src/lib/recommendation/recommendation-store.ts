import { generateCode, generateId, nowIso } from './recommendation-helpers'
import { RECOMMENDATION_CONFIG } from './recommendation-config'
import type {
  CustomerSegment,
  CrossSellSuggestion,
  CustomerInteraction,
  CustomerPreference,
  HomePageSlot,
  ProductCatalog,
  RecommendationAuditEntry,
  RecommendationEvent,
  RecommendationItem,
  RecommendationSet,
  RecommendationStore,
  UpsellSuggestion,
} from './recommendation-types'

export function createRecommendationStore(): RecommendationStore {
  return {
    catalog: new Map(),
    interactions: new Map(),
    preferences: new Map(),
    segments: new Map(),
    recommendationSets: new Map(),
    recommendationItems: new Map(),
    crossSellSuggestions: new Map(),
    upsellSuggestions: new Map(),
    homePageSlots: new Map(),
    events: new Map(),
    catalogSequence: 0,
    interactionSequence: 0,
    preferenceSequence: 0,
    segmentSequence: 0,
    setSequence: 0,
    itemSequence: 0,
    crossSellSequence: 0,
    upsellSequence: 0,
    slotSequence: 0,
    eventSequence: 0,
    auditLog: [],
  }
}

export function getProductBySku(store: RecommendationStore, sku: string): ProductCatalog | undefined {
  return store.catalog.get(sku)
}

export function listCatalog(store: RecommendationStore, includeInactive: boolean = false): ProductCatalog[] {
  const all = Array.from(store.catalog.values())
  return (includeInactive ? all : all.filter((p) => p.active)).sort((a, b) =>
    a.name.localeCompare(b.name),
  )
}

export function listActiveProducts(store: RecommendationStore): ProductCatalog[] {
  return Array.from(store.catalog.values())
    .filter((p) => p.active)
    .sort((a, b) => a.name.localeCompare(b.name))
}

export function getInteractionById(store: RecommendationStore, id: string): CustomerInteraction | undefined {
  return store.interactions.get(id)
}

export function listInteractionsByCustomer(store: RecommendationStore, customerId: string): CustomerInteraction[] {
  return Array.from(store.interactions.values())
    .filter((i) => i.customerId === customerId)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
}

export function listInteractionsBySku(store: RecommendationStore, sku: string): CustomerInteraction[] {
  return Array.from(store.interactions.values())
    .filter((i) => i.sku === sku)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
}

export function listAllInteractions(store: RecommendationStore): CustomerInteraction[] {
  return Array.from(store.interactions.values()).sort((a, b) =>
    b.occurredAt.localeCompare(a.occurredAt),
  )
}

export function getPreferenceByCustomer(store: RecommendationStore, customerId: string): CustomerPreference | undefined {
  return store.preferences.get(customerId)
}

export function listAllPreferences(store: RecommendationStore): CustomerPreference[] {
  return Array.from(store.preferences.values()).sort((a, b) =>
    b.totalSpent - a.totalSpent,
  )
}

export function getSegmentById(store: RecommendationStore, id: string): CustomerSegment | undefined {
  return store.segments.get(id)
}

export function listSegments(store: RecommendationStore, includeInactive: boolean = false): CustomerSegment[] {
  const all = Array.from(store.segments.values())
  return (includeInactive ? all : all.filter((s) => s.active)).sort((a, b) => a.priority - b.priority)
}

export function getRecommendationSetById(store: RecommendationStore, id: string): RecommendationSet | undefined {
  return store.recommendationSets.get(id)
}

export function listRecommendationSets(store: RecommendationStore): RecommendationSet[] {
  return Array.from(store.recommendationSets.values()).sort((a, b) =>
    b.generatedAt.localeCompare(a.generatedAt),
  )
}

export function getRecommendationItemById(store: RecommendationStore, id: string): RecommendationItem | undefined {
  return store.recommendationItems.get(id)
}

export function listItemsBySet(store: RecommendationStore, setId: string): RecommendationItem[] {
  return Array.from(store.recommendationItems.values())
    .filter((i) => i.setId === setId)
    .sort((a, b) => a.rank - b.rank)
}

export function getCrossSellById(store: RecommendationStore, id: string): CrossSellSuggestion | undefined {
  return store.crossSellSuggestions.get(id)
}

export function listCrossSellSuggestions(store: RecommendationStore, includeInactive: boolean = false): CrossSellSuggestion[] {
  const all = Array.from(store.crossSellSuggestions.values())
  return (includeInactive ? all : all.filter((s) => s.active)).sort((a, b) => a.priority - b.priority)
}

export function listCrossSellBySourceSku(store: RecommendationStore, sourceSku: string): CrossSellSuggestion[] {
  return Array.from(store.crossSellSuggestions.values())
    .filter((s) => s.sourceSku === sourceSku)
    .sort((a, b) => b.confidence - a.confidence)
}

export function getUpsellById(store: RecommendationStore, id: string): UpsellSuggestion | undefined {
  return store.upsellSuggestions.get(id)
}

export function listUpsellSuggestions(store: RecommendationStore, includeInactive: boolean = false): UpsellSuggestion[] {
  const all = Array.from(store.upsellSuggestions.values())
  return (includeInactive ? all : all.filter((s) => s.active)).sort((a, b) => a.priority - b.priority)
}

export function listUpsellBySourceSku(store: RecommendationStore, sourceSku: string): UpsellSuggestion[] {
  return Array.from(store.upsellSuggestions.values())
    .filter((s) => s.sourceSku === sourceSku)
    .sort((a, b) => a.priceDelta - b.priceDelta)
}

export function getHomePageSlotById(store: RecommendationStore, id: string): HomePageSlot | undefined {
  return store.homePageSlots.get(id)
}

export function listHomePageSlots(store: RecommendationStore, includeInactive: boolean = false): HomePageSlot[] {
  const all = Array.from(store.homePageSlots.values())
  return (includeInactive ? all : all.filter((s) => s.active)).sort((a, b) => a.priority - b.priority)
}

export function getEventById(store: RecommendationStore, id: string): RecommendationEvent | undefined {
  return store.events.get(id)
}

export function listEventsBySet(store: RecommendationStore, setId: string): RecommendationEvent[] {
  return Array.from(store.events.values())
    .filter((e) => e.setId === setId)
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
}

export function nextCatalogSequence(store: RecommendationStore): number {
  store.catalogSequence += 1
  return store.catalogSequence
}

export function nextInteractionSequence(store: RecommendationStore): number {
  store.interactionSequence += 1
  return store.interactionSequence
}

export function nextPreferenceSequence(store: RecommendationStore): number {
  store.preferenceSequence += 1
  return store.preferenceSequence
}

export function nextSegmentSequence(store: RecommendationStore): number {
  store.segmentSequence += 1
  return store.segmentSequence
}

export function nextSetSequence(store: RecommendationStore): number {
  store.setSequence += 1
  return store.setSequence
}

export function nextItemSequence(store: RecommendationStore): number {
  store.itemSequence += 1
  return store.itemSequence
}

export function nextCrossSellSequence(store: RecommendationStore): number {
  store.crossSellSequence += 1
  return store.crossSellSequence
}

export function nextUpsellSequence(store: RecommendationStore): number {
  store.upsellSequence += 1
  return store.upsellSequence
}

export function nextSlotSequence(store: RecommendationStore): number {
  store.slotSequence += 1
  return store.slotSequence
}

export function nextEventSequence(store: RecommendationStore): number {
  store.eventSequence += 1
  return store.eventSequence
}

export function nextCatalogCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultCatalogPrefix, RECOMMENDATION_CONFIG.catalogCodeLength)
}

export function nextSetCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultSetPrefix, RECOMMENDATION_CONFIG.setCodeLength)
}

export function nextItemCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultItemPrefix, RECOMMENDATION_CONFIG.itemCodeLength)
}

export function nextCrossSellCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultCrossSellPrefix, RECOMMENDATION_CONFIG.crossSellCodeLength)
}

export function nextUpsellCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultUpsellPrefix, RECOMMENDATION_CONFIG.upsellCodeLength)
}

export function nextSlotCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultSlotPrefix, RECOMMENDATION_CONFIG.slotCodeLength)
}

export function nextSegmentCode(): string {
  return generateCode(RECOMMENDATION_CONFIG.defaultSegmentPrefix, RECOMMENDATION_CONFIG.segmentCodeLength)
}

export function appendRecommendationEvent(
  store: RecommendationStore,
  type: string,
  payload: unknown,
): RecommendationAuditEntry {
  const entry: RecommendationAuditEntry = {
    id: generateId('evt'),
    type,
    payload,
    occurredAt: nowIso(),
  }
  store.auditLog.push(entry)
  if (store.auditLog.length > RECOMMENDATION_CONFIG.maxAuditEntries) {
    store.auditLog.shift()
  }
  return entry
}

export function recordRecommendationEvent(
  store: RecommendationStore,
  event: Omit<RecommendationEvent, 'id'>,
): RecommendationEvent {
  const id = `rev_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
  const full: RecommendationEvent = { ...event, id }
  store.events.set(id, full)
  return full
}
