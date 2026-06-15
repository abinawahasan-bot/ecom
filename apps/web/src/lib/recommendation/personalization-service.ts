import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { NotFoundError, ValidationError, SlotInactiveError } from './recommendation-errors'
import { isValidPlacement, isValidStrategy, nowIso, tierMeetsRequirement } from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import { generateId } from './recommendation-helpers'
import {
  getHomePageSlotById,
  listHomePageSlots,
  nextSlotSequence,
} from './recommendation-store'
import { generateRecommendations } from './recommendation-engine-service'
import { evaluateCustomerSegments } from './segment-service'
import { listActiveCrossSell, suggestCrossSellForSku } from './cross-sell-service'
import { listActiveUpsell, suggestUpsellForSku } from './upsell-service'
import type {
  CreateHomePageSlotInput,
  HomePageLayout,
  HomePageSlot,
  HomePageSlotResult,
  RecommendationSet,
  RecommendationStore,
  UpdateHomePageSlotInput,
} from './recommendation-types'

export function createHomePageSlot(
  store: RecommendationStore,
  input: CreateHomePageSlotInput,
): HomePageSlot {
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Slot name is required', 'name')
  if (!isValidPlacement(input.placement)) throw new ValidationError(`Invalid placement: ${input.placement}`, 'placement')
  if (!isValidStrategy(input.strategy)) throw new ValidationError(`Invalid strategy: ${input.strategy}`, 'strategy')
  if (!isValidStrategy(input.fallbackStrategy)) throw new ValidationError(`Invalid fallback strategy: ${input.fallbackStrategy}`, 'fallbackStrategy')
  if (input.maxItems < 1) throw new ValidationError('maxItems must be at least 1', 'maxItems')
  if (input.maxItems > 50) throw new ValidationError('maxItems cannot exceed 50', 'maxItems')

  const now = nowIso()
  const seq = nextSlotSequence(store)
  const slot: HomePageSlot = {
    id: generateId('hps'),
    slotNumber: `HPS-${seq.toString().padStart(6, '0')}`,
    name: input.name,
    description: input.description,
    placement: input.placement,
    strategy: input.strategy,
    maxItems: input.maxItems,
    segmentIds: input.segmentIds ?? [],
    fallbackStrategy: input.fallbackStrategy,
    active: true,
    priority: input.priority ?? 100,
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    createdAt: now,
    updatedAt: now,
  }
  store.homePageSlots.set(slot.id, slot)
  appendEvent(store, 'homepage_slot.created', { id: slot.id, name: slot.name, placement: slot.placement })
  return slot
}

export function updateHomePageSlot(
  store: RecommendationStore,
  id: string,
  input: UpdateHomePageSlotInput,
): HomePageSlot {
  const existing = getHomePageSlotById(store, id)
  if (!existing) throw new NotFoundError('Homepage slot', id)
  if (input.placement !== undefined && !isValidPlacement(input.placement)) {
    throw new ValidationError(`Invalid placement: ${input.placement}`, 'placement')
  }
  if (input.strategy !== undefined && !isValidStrategy(input.strategy)) {
    throw new ValidationError(`Invalid strategy: ${input.strategy}`, 'strategy')
  }
  if (input.fallbackStrategy !== undefined && !isValidStrategy(input.fallbackStrategy)) {
    throw new ValidationError(`Invalid fallback strategy: ${input.fallbackStrategy}`, 'fallbackStrategy')
  }
  if (input.maxItems !== undefined && (input.maxItems < 1 || input.maxItems > 50)) {
    throw new ValidationError('maxItems must be between 1 and 50', 'maxItems')
  }
  const updated: HomePageSlot = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.placement !== undefined ? { placement: input.placement } : {}),
    ...(input.strategy !== undefined ? { strategy: input.strategy } : {}),
    ...(input.maxItems !== undefined ? { maxItems: input.maxItems } : {}),
    ...(input.segmentIds !== undefined ? { segmentIds: input.segmentIds } : {}),
    ...(input.fallbackStrategy !== undefined ? { fallbackStrategy: input.fallbackStrategy } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.priority !== undefined ? { priority: input.priority } : {}),
    ...(input.startsAt !== undefined ? { startsAt: input.startsAt } : {}),
    ...(input.endsAt !== undefined ? { endsAt: input.endsAt } : {}),
    updatedAt: nowIso(),
  }
  store.homePageSlots.set(id, updated)
  appendEvent(store, 'homepage_slot.updated', { id, fields: Object.keys(input) })
  return updated
}

export function deactivateHomePageSlot(store: RecommendationStore, id: string): HomePageSlot {
  const existing = getHomePageSlotById(store, id)
  if (!existing) throw new NotFoundError('Homepage slot', id)
  const updated: HomePageSlot = { ...existing, active: false, updatedAt: nowIso() }
  store.homePageSlots.set(id, updated)
  appendEvent(store, 'homepage_slot.deactivated', { id, name: existing.name })
  return updated
}

export function getHomePageSlot(store: RecommendationStore, id: string): HomePageSlot {
  const s = getHomePageSlotById(store, id)
  if (!s) throw new NotFoundError('Homepage slot', id)
  return s
}

export function listActiveHomePageSlots(store: RecommendationStore): HomePageSlot[] {
  return listHomePageSlots(store, false)
}

export function listAllHomePageSlots(store: RecommendationStore): HomePageSlot[] {
  return listHomePageSlots(store, true)
}

export function generatePersonalizedHomePage(
  store: RecommendationStore,
  customerId: string | undefined,
  sessionId: string | undefined,
): HomePageLayout {
  const segments = customerId ? evaluateCustomerSegments(store, customerId) : []
  const personalized = customerId !== undefined
  const activeSlots = listActiveHomePageSlots(store)
    .filter((s) => isSlotInWindow(s, nowIso()))
    .sort((a, b) => a.priority - b.priority)

  const slotResults: HomePageSlotResult[] = activeSlots.map((slot) => {
    const matches = customerId ? slot.segmentIds.length === 0 || segments.some((s) => slot.segmentIds.includes(s.id)) : slot.segmentIds.length === 0
    const resolvedStrategy = matches ? slot.strategy : slot.fallbackStrategy
    const reason = matches ? 'Direct match' : 'Fallback for non-segment visitor'

    let items: HomePageSlotResult['items'] = []
    if (slot.placement === 'product_detail_cross_sell') {
      const xsells = listActiveCrossSell(store).slice(0, slot.maxItems)
      items = xsells.map((x, i) => ({
        id: `xs_${x.id}`,
        setId: 'cross-sell',
        sku: x.targetSku,
        rank: i + 1,
        score: x.confidence,
        reason: x.rule.replace(/_/g, ' '),
        reasonCode: 'co_purchase' as const,
        confidence: x.confidence,
        shown: false,
        clicked: false,
        added: false,
        purchased: false,
        createdAt: nowIso(),
      }))
    } else if (slot.placement === 'product_detail_upsell') {
      const upsells = listActiveUpsell(store).slice(0, slot.maxItems)
      items = upsells.map((u, i) => ({
        id: `up_${u.id}`,
        setId: 'upsell',
        sku: u.targetSku,
        rank: i + 1,
        score: u.conversionRate,
        reason: u.valueProposition,
        reasonCode: 'tier_upgrade' as const,
        confidence: u.conversionRate,
        shown: false,
        clicked: false,
        added: false,
        purchased: false,
        createdAt: nowIso(),
      }))
    } else {
      const set: RecommendationSet = generateRecommendations(store, {
        ...(customerId !== undefined ? { customerId } : {}),
        ...(sessionId !== undefined ? { sessionId } : {}),
        strategy: resolvedStrategy,
        context: 'homepage',
        placement: slot.placement,
        maxItems: slot.maxItems,
      })
      items = set.items
    }

    return { slot, items, resolvedStrategy, reason }
  })

  const layout: HomePageLayout = {
    ...(customerId !== undefined ? { customerId } : {}),
    ...(sessionId !== undefined ? { sessionId } : {}),
    segments,
    slots: slotResults,
    generatedAt: nowIso(),
    personalized,
  }
  appendEvent(store, 'homepage.layout_generated', { customerId, sessionId, slotCount: slotResults.length, personalized })
  return layout
}

export function previewHomePageSlot(
  store: RecommendationStore,
  slotId: string,
  customerId: string | undefined,
): HomePageSlotResult {
  const slot = getHomePageSlot(store, slotId)
  if (!slot.active) throw new SlotInactiveError(slot.slotNumber)
  const segments = customerId ? evaluateCustomerSegments(store, customerId) : []
  const matches = customerId ? slot.segmentIds.length === 0 || segments.some((s) => slot.segmentIds.includes(s.id)) : slot.segmentIds.length === 0
  const resolvedStrategy = matches ? slot.strategy : slot.fallbackStrategy
  const set: RecommendationSet = generateRecommendations(store, {
    ...(customerId !== undefined ? { customerId } : {}),
    strategy: resolvedStrategy,
    context: 'homepage',
    placement: slot.placement,
    maxItems: slot.maxItems,
  })
  return { slot, items: set.items, resolvedStrategy, reason: matches ? 'Direct match' : 'Fallback for non-segment visitor' }
}

export function suggestCrossSellForHomePage(store: RecommendationStore, sourceSku: string): HomePageSlotResult {
  const slot: HomePageSlot = {
    id: 'preview-cross-sell',
    slotNumber: 'HPS-PREVIEW',
    name: 'Cross-sell preview',
    description: 'Cross-sell items for the given source',
    placement: 'product_detail_cross_sell',
    strategy: 'frequently_bought_together',
    maxItems: 5,
    segmentIds: [],
    fallbackStrategy: 'best_selling',
    active: true,
    priority: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  const suggestions = suggestCrossSellForSku(store, sourceSku, slot.maxItems)
  const items = suggestions.map((s, i) => ({
    id: `xsp_${s.id}`,
    setId: 'cross-sell-preview',
    sku: s.targetSku,
    rank: i + 1,
    score: s.confidence,
    reason: s.rule.replace(/_/g, ' '),
    reasonCode: 'co_purchase' as const,
    confidence: s.confidence,
    shown: false,
    clicked: false,
    added: false,
    purchased: false,
    createdAt: nowIso(),
  }))
  return { slot, items, resolvedStrategy: 'frequently_bought_together', reason: `Cross-sell for ${sourceSku}` }
}

export function suggestUpsellForHomePage(store: RecommendationStore, sourceSku: string): HomePageSlotResult {
  const slot: HomePageSlot = {
    id: 'preview-upsell',
    slotNumber: 'HPS-PREVIEW',
    name: 'Upsell preview',
    description: 'Upsell items for the given source',
    placement: 'product_detail_upsell',
    strategy: 'hybrid',
    maxItems: 3,
    segmentIds: [],
    fallbackStrategy: 'best_selling',
    active: true,
    priority: 0,
    createdAt: nowIso(),
    updatedAt: nowIso(),
  }
  const suggestions = suggestUpsellForSku(store, sourceSku, slot.maxItems)
  const items = suggestions.map((s, i) => ({
    id: `usp_${s.id}`,
    setId: 'upsell-preview',
    sku: s.targetSku,
    rank: i + 1,
    score: s.conversionRate,
    reason: s.valueProposition,
    reasonCode: 'tier_upgrade' as const,
    confidence: s.conversionRate,
    shown: false,
    clicked: false,
    added: false,
    purchased: false,
    createdAt: nowIso(),
  }))
  return { slot, items, resolvedStrategy: 'hybrid', reason: `Upsell for ${sourceSku}` }
}

function isSlotInWindow(slot: HomePageSlot, now: string): boolean {
  if (slot.startsAt !== undefined && new Date(slot.startsAt).getTime() > new Date(now).getTime()) return false
  if (slot.endsAt !== undefined && new Date(slot.endsAt).getTime() < new Date(now).getTime()) return false
  return true
}

void RECOMMENDATION_CONFIG
void tierMeetsRequirement
