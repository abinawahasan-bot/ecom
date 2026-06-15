import { RECOMMENDATION_CONFIG } from './recommendation-config'
import { StrategyUnavailableError, ValidationError } from './recommendation-errors'
import {
  addMinutesIso,
  cosineSimilarity,
  daysBetween,
  isActiveProduct,
  isNewArrival,
  jaccardIndex,
  nowIso,
  priceWithinRange,
} from './recommendation-helpers'
import { appendEvent } from './recommendation-events'
import {
  generateId,
} from './recommendation-helpers'
import {
  getPreferenceByCustomer,
  getProductBySku,
  listActiveProducts,
  listInteractionsByCustomer,
  listItemsBySet,
  nextSetSequence,
  recordRecommendationEvent,
} from './recommendation-store'
import type {
  GenerateRecommendationsInput,
  ProductCatalog,
  RecommendationItem,
  RecommendationSet,
  RecommendationStore,
} from './recommendation-types'

export function generateRecommendations(
  store: RecommendationStore,
  input: GenerateRecommendationsInput,
): RecommendationSet {
  const maxItems = input.maxItems ?? RECOMMENDATION_CONFIG.defaultMaxItemsPerSet
  if (maxItems < 1) throw new ValidationError('maxItems must be at least 1', 'maxItems')
  if (maxItems > 50) throw new ValidationError('maxItems cannot exceed 50', 'maxItems')

  const candidates = listActiveProducts(store).filter((p) => p.active)
  let filtered: ProductCatalog[] = candidates

  if (input.categoryFilter !== undefined) {
    filtered = filtered.filter((p) => p.category === input.categoryFilter)
  }
  if (input.brandFilter !== undefined) {
    filtered = filtered.filter((p) => p.brand === input.brandFilter)
  }
  if (input.sourceSku !== undefined) {
    const source = getProductBySku(store, input.sourceSku)
    if (!source) {
      throw new StrategyUnavailableError(input.strategy, `Source SKU '${input.sourceSku}' not found in catalog`)
    }
    filtered = filtered.filter((p) => p.sku !== input.sourceSku)
  }

  let scored: { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] = []

  switch (input.strategy) {
    case 'collaborative_filtering':
      scored = scoreCollaborativeFiltering(store, input.customerId, filtered)
      break
    case 'content_based':
      scored = scoreContentBased(store, input.sourceSku, filtered)
      break
    case 'trending':
      scored = scoreTrending(store, filtered)
      break
    case 'best_selling':
      scored = scoreBestSelling(store, filtered)
      break
    case 'new_arrivals':
      scored = scoreNewArrivals(store, filtered)
      break
    case 'frequently_bought_together':
      scored = scoreFrequentlyBoughtTogether(store, input.sourceSku, filtered)
      break
    case 'customers_also_viewed':
      scored = scoreCustomersAlsoViewed(store, input.sourceSku, filtered)
      break
    case 'personalized':
      scored = scorePersonalized(store, input.customerId, filtered)
      break
    case 'hybrid':
      scored = scoreHybrid(store, input.customerId, input.sourceSku, filtered)
      break
  }

  const top = scored.slice(0, maxItems)
  const set = persistSet(store, input, top)
  appendEvent(store, 'recommendation.generated', {
    setId: set.id,
    strategy: input.strategy,
    context: input.context,
    placement: input.placement,
    totalItems: top.length,
  })
  return set
}

function scoreCollaborativeFiltering(
  store: RecommendationStore,
  customerId: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  if (!customerId) {
    return scoreTrending(store, candidates)
  }
  const myInteractions = listInteractionsByCustomer(store, customerId)
  const mySkus = new Set(myInteractions.map((i) => i.sku))
  if (mySkus.size === 0) {
    return scoreTrending(store, candidates)
  }

  const customerVectors = new Map<string, Map<string, number>>()
  for (const other of listAllCustomersWhoViewed(store, mySkus)) {
    if (other === customerId) continue
    const vec = new Map<string, number>()
    for (const i of listInteractionsByCustomer(store, other)) {
      vec.set(i.sku, (vec.get(i.sku) ?? 0) + i.weight)
    }
    customerVectors.set(other, vec)
  }

  if (customerVectors.size === 0) {
    return scoreContentBased(store, undefined, candidates)
  }

  const myVec = new Map<string, number>()
  for (const i of myInteractions) {
    myVec.set(i.sku, (myVec.get(i.sku) ?? 0) + i.weight)
  }

  const scores = new Map<string, number>()
  for (const [otherId, otherVec] of customerVectors) {
    const myArray = Array.from(myVec.entries())
    const otherArray = Array.from(otherVec.entries())
    const allSkus = new Set([...myArray.map((e) => e[0]), ...otherArray.map((e) => e[0])])
    const myArr: number[] = []
    const otherArr: number[] = []
    for (const sku of allSkus) {
      myArr.push(myVec.get(sku) ?? 0)
      otherArr.push(otherVec.get(sku) ?? 0)
    }
    const sim = cosineSimilarity(myArr, otherArr)
    if (sim <= 0) continue
    for (const [sku, weight] of otherVec) {
      if (mySkus.has(sku)) continue
      scores.set(sku, (scores.get(sku) ?? 0) + sim * weight)
    }
    void otherId
  }

  return candidates
    .filter((p) => scores.has(p.sku))
    .map((p) => {
      const s = scores.get(p.sku) ?? 0
      return { product: p, score: s, reason: 'Customers with similar taste also liked this', reasonCode: 'co_purchase' as const, confidence: Math.min(1, s / 10) }
    })
    .sort((a, b) => b.score - a.score)
}

function scoreContentBased(
  store: RecommendationStore,
  sourceSku: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  const source = sourceSku ? getProductBySku(store, sourceSku) : undefined
  if (!source) {
    return scoreBestSelling(store, candidates)
  }

  return candidates
    .map((p) => {
      const categoryScore = p.category === source.category ? 0.4 : 0
      const brandScore = p.brand === source.brand ? 0.2 : 0
      const attrOverlap = jaccardIndex(source.attributes, p.attributes)
      const tagOverlap = jaccardIndex(source.tags, p.tags)
      const collOverlap = jaccardIndex(source.collections, p.collections)
      const priceDelta = Math.abs(p.basePrice - source.basePrice) / Math.max(1, source.basePrice)
      const priceScore = priceDelta < 0.3 ? 0.15 : priceDelta < 0.6 ? 0.08 : 0
      const score = categoryScore + brandScore + attrOverlap * 0.3 + tagOverlap * 0.2 + collOverlap * 0.2 + priceScore
      return {
        product: p,
        score,
        reason: `Similar to ${source.name}`,
        reasonCode: 'similar_content' as const,
        confidence: Math.min(1, score),
      }
    })
    .sort((a, b) => b.score - a.score)
}

function scoreTrending(
  store: RecommendationStore,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  const now = nowIso()
  const windowDays = RECOMMENDATION_CONFIG.trendingWindowDays
  const counts = new Map<string, number>()
  for (const i of store.interactions.values()) {
    if (daysBetween(i.occurredAt, now) > windowDays) continue
    if (i.type === 'view' || i.type === 'add_to_cart' || i.type === 'purchase') {
      counts.set(i.sku, (counts.get(i.sku) ?? 0) + i.weight)
    }
  }
  return candidates
    .map((p) => {
      const c = counts.get(p.sku) ?? 0
      return { product: p, score: c, reason: 'Trending now', reasonCode: 'trending' as const, confidence: Math.min(1, c / 100) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
}

function scoreBestSelling(
  store: RecommendationStore,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  const purchaseCounts = new Map<string, number>()
  for (const i of store.interactions.values()) {
    if (i.type === 'purchase') {
      purchaseCounts.set(i.sku, (purchaseCounts.get(i.sku) ?? 0) + 1)
    }
  }
  return candidates
    .map((p) => {
      const c = purchaseCounts.get(p.sku) ?? 0
      return { product: p, score: c, reason: 'Best seller', reasonCode: 'bestseller' as const, confidence: Math.min(1, c / 50) }
    })
    .sort((a, b) => b.score - a.score)
}

function scoreNewArrivals(
  _store: RecommendationStore,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  const now = nowIso()
  return candidates
    .filter((p) => isNewArrival(p, now))
    .map((p) => {
      const recencyScore = 1 - (daysBetween(p.launchedAt, now) / RECOMMENDATION_CONFIG.newArrivalWindowDays)
      return { product: p, score: recencyScore, reason: 'New arrival', reasonCode: 'new_arrival' as const, confidence: recencyScore }
    })
    .sort((a, b) => b.score - a.score)
}

function scoreFrequentlyBoughtTogether(
  store: RecommendationStore,
  sourceSku: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  if (!sourceSku) {
    return scoreBestSelling(store, candidates)
  }
  return candidates
    .map((p) => {
      let co = 0
      for (const s of store.crossSellSuggestions.values()) {
        if (!s.active) continue
        if (s.sourceSku === sourceSku && s.targetSku === p.sku) {
          co += s.confidence * 100
        }
      }
      return {
        product: p,
        score: co,
        reason: 'Frequently bought together',
        reasonCode: 'co_purchase' as const,
        confidence: Math.min(1, co / 100),
      }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
}

function scoreCustomersAlsoViewed(
  store: RecommendationStore,
  sourceSku: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  if (!sourceSku) {
    return scoreTrending(store, candidates)
  }
  const viewCounts = new Map<string, number>()
  for (const i of store.interactions.values()) {
    if (i.type === 'view' && i.sku !== sourceSku) {
      viewCounts.set(i.sku, (viewCounts.get(i.sku) ?? 0) + 1)
    }
  }
  return candidates
    .map((p) => {
      const c = viewCounts.get(p.sku) ?? 0
      return { product: p, score: c, reason: 'Customers also viewed', reasonCode: 'category_match' as const, confidence: Math.min(1, c / 50) }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
}

function scorePersonalized(
  store: RecommendationStore,
  customerId: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  if (!customerId) {
    return scoreBestSelling(store, candidates)
  }
  const pref = getPreferenceByCustomer(store, customerId)
  if (!pref) {
    return scoreBestSelling(store, candidates)
  }
  return candidates
    .map((p) => {
      let score = 0
      if (pref.favoriteCategories.includes(p.category)) score += 0.3
      if (pref.preferredBrands.includes(p.brand)) score += 0.2
      const attrOverlap = jaccardIndex(pref.preferredAttributes, p.attributes)
      score += attrOverlap * 0.2
      if (priceWithinRange(p.basePrice, pref.priceRangeMin, pref.priceRangeMax)) score += 0.15
      const collOverlap = jaccardIndex(p.collections, pref.favoriteCategories.map((c) => c.toString()))
      score += collOverlap * 0.1
      const recentActivity = listInteractionsByCustomer(store, customerId)
        .filter((i) => i.sku === p.sku && i.type === 'purchase')
        .length
      if (recentActivity > 0) score -= 0.5
      return {
        product: p,
        score,
        reason: 'Personalized for you',
        reasonCode: 'personalized' as const,
        confidence: Math.min(1, score),
      }
    })
    .sort((a, b) => b.score - a.score)
}

function scoreHybrid(
  store: RecommendationStore,
  customerId: string | undefined,
  sourceSku: string | undefined,
  candidates: ProductCatalog[],
): { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[] {
  const trending = scoreTrending(store, candidates)
  const personalized = scorePersonalized(store, customerId, candidates)
  const content = scoreContentBased(store, sourceSku, candidates)
  const map = new Map<string, { product: ProductCatalog; score: number; reasons: string[]; reasonCode: RecommendationItem['reasonCode']; confidence: number }>()

  for (const t of trending) {
    const cur = map.get(t.product.sku) ?? { product: t.product, score: 0, reasons: [], reasonCode: t.reasonCode, confidence: 0 }
    cur.score += t.score * 0.3
    cur.reasons.push(t.reason)
    cur.confidence = Math.max(cur.confidence, t.confidence)
    map.set(t.product.sku, cur)
  }
  for (const p of personalized) {
    const cur = map.get(p.product.sku) ?? { product: p.product, score: 0, reasons: [], reasonCode: p.reasonCode, confidence: 0 }
    cur.score += p.score * 0.4
    cur.reasons.push(p.reason)
    cur.confidence = Math.max(cur.confidence, p.confidence)
    map.set(p.product.sku, cur)
  }
  for (const c of content) {
    const cur = map.get(c.product.sku) ?? { product: c.product, score: 0, reasons: [], reasonCode: c.reasonCode, confidence: 0 }
    cur.score += c.score * 0.3
    cur.reasons.push(c.reason)
    cur.confidence = Math.max(cur.confidence, c.confidence)
    map.set(c.product.sku, cur)
  }

  return Array.from(map.values())
    .map((x) => ({
      product: x.product,
      score: x.score,
      reason: x.reasons.join(' · '),
      reasonCode: x.reasonCode,
      confidence: x.confidence,
    }))
    .sort((a, b) => b.score - a.score)
}

function listAllCustomersWhoViewed(store: RecommendationStore, skus: Set<string>): string[] {
  const result = new Set<string>()
  for (const i of store.interactions.values()) {
    if (skus.has(i.sku)) {
      result.add(i.customerId)
    }
  }
  return Array.from(result)
}

function persistSet(
  store: RecommendationStore,
  input: GenerateRecommendationsInput,
  top: { product: ProductCatalog; score: number; reason: string; reasonCode: RecommendationItem['reasonCode']; confidence: number }[],
): RecommendationSet {
  const now = nowIso()
  const seq = nextSetSequence(store)
  const setId = generateId('rset')
  const set: RecommendationSet = {
    id: setId,
    setNumber: `RSET-${seq.toString().padStart(6, '0')}`,
    strategy: input.strategy,
    context: input.context,
    placement: input.placement,
    ...(input.customerId !== undefined ? { customerId: input.customerId } : {}),
    ...(input.sessionId !== undefined ? { sessionId: input.sessionId } : {}),
    items: [],
    totalItems: top.length,
    generatedAt: now,
    expiresAt: addMinutesIso(now, RECOMMENDATION_CONFIG.defaultRecommendationTtlMinutes),
    algorithm: input.strategy,
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
  }
  store.recommendationSets.set(setId, set)

  for (let i = 0; i < top.length; i++) {
    const t = top[i]!
    const itemId = generateId('rit')
    const item: RecommendationItem = {
      id: itemId,
      setId,
      sku: t.product.sku,
      rank: i + 1,
      score: t.score,
      reason: t.reason,
      reasonCode: t.reasonCode,
      confidence: t.confidence,
      shown: false,
      clicked: false,
      added: false,
      purchased: false,
      createdAt: now,
    }
    store.recommendationItems.set(itemId, item)
  }
  set.items = listItemsBySet(store, setId)
  return set
}

export function getRecommendationSet(store: RecommendationStore, id: string): RecommendationSet {
  const set = store.recommendationSets.get(id)
  if (!set) throw new ValidationError(`Recommendation set '${id}' not found`, 'setId')
  return set
}

export function listRecommendationSetsForCustomer(
  store: RecommendationStore,
  customerId: string,
): RecommendationSet[] {
  return Array.from(store.recommendationSets.values())
    .filter((s) => s.customerId === customerId)
    .sort((a, b) => b.generatedAt.localeCompare(a.generatedAt))
}

export function markItemShown(store: RecommendationStore, itemId: string): RecommendationItem {
  const item = store.recommendationItems.get(itemId)
  if (!item) throw new ValidationError(`Recommendation item '${itemId}' not found`, 'itemId')
  const updated: RecommendationItem = { ...item, shown: true }
  store.recommendationItems.set(itemId, updated)
  recordRecommendationEvent(store, {
    setId: item.setId,
    itemId,
    action: 'impression',
    occurredAt: nowIso(),
  })
  appendEvent(store, 'recommendation_item.shown', { itemId, sku: item.sku })
  return updated
}

export function markItemClicked(store: RecommendationStore, itemId: string): RecommendationItem {
  const item = store.recommendationItems.get(itemId)
  if (!item) throw new ValidationError(`Recommendation item '${itemId}' not found`, 'itemId')
  const updated: RecommendationItem = { ...item, clicked: true }
  store.recommendationItems.set(itemId, updated)
  recordRecommendationEvent(store, {
    setId: item.setId,
    itemId,
    action: 'click',
    occurredAt: nowIso(),
  })
  appendEvent(store, 'recommendation_item.clicked', { itemId, sku: item.sku })
  return updated
}

export function markItemAdded(store: RecommendationStore, itemId: string): RecommendationItem {
  const item = store.recommendationItems.get(itemId)
  if (!item) throw new ValidationError(`Recommendation item '${itemId}' not found`, 'itemId')
  const updated: RecommendationItem = { ...item, added: true }
  store.recommendationItems.set(itemId, updated)
  recordRecommendationEvent(store, {
    setId: item.setId,
    itemId,
    action: 'add_to_cart',
    occurredAt: nowIso(),
  })
  appendEvent(store, 'recommendation_item.added', { itemId, sku: item.sku })
  return updated
}

export function markItemPurchased(store: RecommendationStore, itemId: string): RecommendationItem {
  const item = store.recommendationItems.get(itemId)
  if (!item) throw new ValidationError(`Recommendation item '${itemId}' not found`, 'itemId')
  const updated: RecommendationItem = { ...item, purchased: true }
  store.recommendationItems.set(itemId, updated)
  recordRecommendationEvent(store, {
    setId: item.setId,
    itemId,
    action: 'purchase',
    occurredAt: nowIso(),
  })
  appendEvent(store, 'recommendation_item.purchased', { itemId, sku: item.sku })
  return updated
}

export function dismissItem(store: RecommendationStore, itemId: string): RecommendationItem {
  const item = store.recommendationItems.get(itemId)
  if (!item) throw new ValidationError(`Recommendation item '${itemId}' not found`, 'itemId')
  recordRecommendationEvent(store, {
    setId: item.setId,
    itemId,
    action: 'dismiss',
    occurredAt: nowIso(),
  })
  appendEvent(store, 'recommendation_item.dismissed', { itemId, sku: item.sku })
  return item
}

export function listAllSets(store: RecommendationStore): RecommendationSet[] {
  return Array.from(store.recommendationSets.values()).sort((a, b) =>
    b.generatedAt.localeCompare(a.generatedAt),
  )
}

export function listAllItems(store: RecommendationStore): RecommendationItem[] {
  return Array.from(store.recommendationItems.values())
}

export function deleteExpiredSets(store: RecommendationStore, beforeIso: string): number {
  let count = 0
  for (const [id, set] of store.recommendationSets) {
    if (set.expiresAt < beforeIso) {
      store.recommendationSets.delete(id)
      count += 1
    }
  }
  if (count > 0) {
    appendEvent(store, 'recommendation.expired', { deletedCount: count, before: beforeIso })
  }
  return count
}

void isActiveProduct
