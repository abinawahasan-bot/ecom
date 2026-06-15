import {
  formatCategory,
  formatCrossSellRule,
  formatPlacement,
  formatStrategy,
  formatContext,
  formatUpsellRule,
  formatSegmentTier,
  segmentTierTone,
  crossSellRuleTone,
  strategyTone,
  upsellRuleTone,
} from '@/lib/recommendation'
import type {
  CrossSellSuggestion,
  CustomerPreference,
  CustomerSegment,
  HomePageLayout,
  HomePageSlot,
  HomePageSlotResult,
  ProductCatalog,
  RecommendationItem,
  RecommendationSet,
  SegmentCriterion,
  UpsellSuggestion,
} from '@/lib/recommendation'
import type {
  CrossSellSuggestionView,
  CustomerPreferenceView,
  CustomerSegmentView,
  HomePageLayoutView,
  HomePageSlotResultView,
  HomePageSlotView,
  ProductView,
  RecommendationItemView,
  RecommendationSetView,
  RecommendationSlotSummary,
  RecommendationState,
  RecommendationTab,
  RecommendationAction,
  Tone,
  UpsellSuggestionView,
} from './recommendation-types'

export function getRecommendationInitialState(): RecommendationState {
  return {
    activeTab: 'homepage',
    selectedSetId: null,
    selectedCrossSellId: null,
    selectedUpsellId: null,
    selectedSegmentId: null,
    selectedSlotId: null,
    products: {},
    segments: {},
    preferences: {},
    sets: {},
    crossSellSuggestions: {},
    upsellSuggestions: {},
    slots: {},
    homePageLayout: null,
    hydrated: false,
  }
}

export function reduceRecommendationState(state: RecommendationState, action: RecommendationAction): RecommendationState {
  switch (action.type) {
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.tab }
    case 'SELECT_SET':
      return { ...state, selectedSetId: action.id }
    case 'SELECT_CROSS_SELL':
      return { ...state, selectedCrossSellId: action.id }
    case 'SELECT_UPSELL':
      return { ...state, selectedUpsellId: action.id }
    case 'SELECT_SEGMENT':
      return { ...state, selectedSegmentId: action.id }
    case 'SELECT_SLOT':
      return { ...state, selectedSlotId: action.id }
    case 'SET_PRODUCTS':
      return { ...state, products: Object.fromEntries(action.products.map((p) => [p.id, p])) }
    case 'SET_SEGMENTS':
      return { ...state, segments: Object.fromEntries(action.segments.map((s) => [s.id, s])) }
    case 'SET_PREFERENCES':
      return { ...state, preferences: Object.fromEntries(action.preferences.map((p) => [p.customerId, p])) }
    case 'SET_SETS':
      return { ...state, sets: Object.fromEntries(action.sets.map((s) => [s.id, s])) }
    case 'SET_CROSS_SELL':
      return { ...state, crossSellSuggestions: Object.fromEntries(action.crossSellSuggestions.map((c) => [c.id, c])) }
    case 'SET_UPSELL':
      return { ...state, upsellSuggestions: Object.fromEntries(action.upsellSuggestions.map((u) => [u.id, u])) }
    case 'SET_SLOTS':
      return { ...state, slots: Object.fromEntries(action.slots.map((s) => [s.id, s])) }
    case 'SET_HOME_PAGE_LAYOUT':
      return { ...state, homePageLayout: action.layout }
    case 'UPSERT_PRODUCT':
      return { ...state, products: { ...state.products, [action.product.id]: action.product } }
    case 'UPSERT_SEGMENT':
      return { ...state, segments: { ...state.segments, [action.segment.id]: action.segment } }
    case 'UPSERT_PREFERENCE':
      return { ...state, preferences: { ...state.preferences, [action.preference.customerId]: action.preference } }
    case 'UPSERT_SET':
      return {
        ...state,
        sets: { ...state.sets, [action.set.id]: action.set },
      }
    case 'UPSERT_CROSS_SELL':
      return { ...state, crossSellSuggestions: { ...state.crossSellSuggestions, [action.crossSell.id]: action.crossSell } }
    case 'UPSERT_UPSELL':
      return { ...state, upsellSuggestions: { ...state.upsellSuggestions, [action.upsell.id]: action.upsell } }
    case 'UPSERT_SLOT':
      return { ...state, slots: { ...state.slots, [action.slot.id]: action.slot } }
    case 'HYDRATE':
      return { ...state, ...action.state, hydrated: true }
    case 'RESET':
      return getRecommendationInitialState()
    default:
      return state
  }
}

export function formatTone(tone: Tone): string {
  return { success: 'Healthy', info: 'Informational', warning: 'Caution', danger: 'Critical', neutral: 'Neutral' }[tone]
}

export function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

export function formatPriceAmount(amount: number, currency: string): string {
  const isZeroDecimal = currency === 'JPY' || currency === 'IDR'
  const value = isZeroDecimal ? amount : amount / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: isZeroDecimal ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  }).format(value)
}

export function formatDateLabel(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTimeLabel(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function isInWindow(startsAt: string | undefined, endsAt: string | undefined, nowIso: string): boolean {
  if (startsAt !== undefined && new Date(startsAt).getTime() > new Date(nowIso).getTime()) return false
  if (endsAt !== undefined && new Date(endsAt).getTime() < new Date(nowIso).getTime()) return false
  return true
}

export function toProductView(product: ProductCatalog): ProductView {
  return {
    id: product.id,
    sku: product.sku,
    productId: product.productId,
    name: product.name,
    description: product.description,
    category: product.category,
    categoryLabel: formatCategory(product.category),
    brand: product.brand,
    priceLabel: formatPriceAmount(product.basePrice, product.baseCurrency),
    basePrice: product.basePrice,
    baseCurrency: product.baseCurrency,
    attributes: product.attributes,
    tags: product.tags,
    collections: product.collections,
    relatedSkus: product.relatedSkus,
    active: product.active,
    activeLabel: product.active ? 'Active' : 'Discontinued',
    activeTone: product.active ? 'success' : 'danger',
    launchedAtLabel: formatDateLabel(product.launchedAt),
  }
}

export function criterionLabel(c: SegmentCriterion): string {
  switch (c.type) {
    case 'lifetime_spend_min':
      return `Lifetime spend ≥ ${formatPriceAmount(c.value, 'USD')}`
    case 'lifetime_spend_range':
      return `Lifetime spend between ${formatPriceAmount(c.min, 'USD')} and ${formatPriceAmount(c.max, 'USD')}`
    case 'purchase_count_min':
      return `Purchases ≥ ${c.value}`
    case 'last_purchase_within_days':
      return `Last purchase within ${c.value} days`
    case 'category_affinity':
      return `Category affinity: ${formatCategory(c.category)}`
    case 'brand_affinity':
      return `Brand affinity: ${c.brand}`
    case 'attribute_preference':
      return `Attribute: ${c.attribute.replace(/_/g, ' ')}`
    case 'loyalty_tier':
      return `Loyalty tier: ${formatSegmentTier(c.value)}`
  }
}

export function toSegmentView(segment: CustomerSegment): CustomerSegmentView {
  return {
    id: segment.id,
    code: segment.code,
    name: segment.name,
    description: segment.description,
    priority: segment.priority,
    active: segment.active,
    activeLabel: segment.active ? 'Active' : 'Inactive',
    activeTone: segment.active ? 'success' : 'neutral',
    memberCount: segment.memberCount,
    criteriaCount: segment.criteria.length,
    criteriaLabel: segment.criteria.length === 0 ? 'No criteria' : segment.criteria.length === 1 ? '1 criterion' : `${segment.criteria.length} criteria`,
    priorityLabel: `P${segment.priority}`,
    createdAtLabel: formatDateLabel(segment.createdAt),
  }
}

export function toPreferenceView(pref: CustomerPreference): CustomerPreferenceView {
  return {
    customerId: pref.customerId,
    favoriteCategories: pref.favoriteCategories,
    preferredBrands: pref.preferredBrands,
    preferredAttributes: pref.preferredAttributes,
    priceRangeMinLabel: formatPriceAmount(pref.priceRangeMin, pref.preferredCurrency),
    priceRangeMaxLabel: formatPriceAmount(pref.priceRangeMax, pref.preferredCurrency),
    priceRangeLabel: `${formatPriceAmount(pref.priceRangeMin, pref.preferredCurrency)} – ${formatPriceAmount(pref.priceRangeMax, pref.preferredCurrency)}`,
    totalPurchases: pref.totalPurchases,
    totalSpentLabel: formatPriceAmount(pref.totalSpent, pref.preferredCurrency),
    segmentCount: pref.segmentIds.length,
    optedInPersonalization: pref.optedInPersonalization,
    optedInLabel: pref.optedInPersonalization ? 'Opted in' : 'Opted out',
    optedInTone: pref.optedInPersonalization ? 'success' : 'neutral',
    lastActiveAtLabel: formatDateTimeLabel(pref.lastActiveAt),
  }
}

export function toRecommendationItemView(item: RecommendationItem): RecommendationItemView {
  const engagement = item.purchased ? 'Purchased' : item.added ? 'Added' : item.clicked ? 'Clicked' : item.shown ? 'Viewed' : 'Unseen'
  const engagementTone: Tone = item.purchased ? 'success' : item.added ? 'info' : item.clicked ? 'warning' : item.shown ? 'neutral' : 'danger'
  return {
    id: item.id,
    setId: item.setId,
    sku: item.sku,
    rank: item.rank,
    scoreLabel: item.score.toFixed(2),
    reason: item.reason,
    reasonCode: item.reasonCode,
    confidenceLabel: formatPercent(item.confidence),
    confidenceTone: item.confidence >= 0.7 ? 'success' : item.confidence >= 0.4 ? 'warning' : 'danger',
    shown: item.shown,
    clicked: item.clicked,
    added: item.added,
    purchased: item.purchased,
    engagementLabel: engagement,
    engagementTone,
    createdAtLabel: formatDateTimeLabel(item.createdAt),
  }
}

export function toRecommendationSetView(set: RecommendationSet, items: RecommendationItem[]): RecommendationSetView {
  const expired = set.expiresAt !== undefined && new Date(set.expiresAt).getTime() <= Date.now()
  return {
    id: set.id,
    setNumber: set.setNumber,
    strategy: set.strategy,
    strategyLabel: formatStrategy(set.strategy),
    strategyTone: strategyTone(set.strategy),
    context: set.context,
    contextLabel: formatContext(set.context),
    placement: set.placement,
    placementLabel: formatPlacement(set.placement),
    customerId: set.customerId ?? null,
    sessionId: set.sessionId ?? null,
    items: items.map(toRecommendationItemView),
    totalItems: items.length,
    generatedAtLabel: formatDateTimeLabel(set.generatedAt),
    expiresAtLabel: formatDateTimeLabel(set.expiresAt),
    algorithm: set.algorithm,
    isExpired: expired,
    expiredLabel: expired ? 'Expired' : 'Active',
    expiredTone: expired ? 'danger' : 'success',
  }
}

export function toCrossSellSuggestionView(s: CrossSellSuggestion): CrossSellSuggestionView {
  return {
    id: s.id,
    suggestionNumber: s.suggestionNumber,
    rule: s.rule,
    ruleLabel: formatCrossSellRule(s.rule),
    ruleTone: crossSellRuleTone(s.rule),
    sourceSku: s.sourceSku,
    targetSku: s.targetSku,
    confidenceLabel: formatPercent(s.confidence),
    confidenceTone: s.confidence >= 0.7 ? 'success' : s.confidence >= 0.4 ? 'warning' : 'danger',
    coOccurrenceCount: s.coOccurrenceCount,
    totalOrders: s.totalOrders,
    conversionRateLabel: formatPercent(s.conversionRate),
    priority: s.priority,
    active: s.active,
    activeLabel: s.active ? 'Active' : 'Inactive',
    activeTone: s.active ? 'success' : 'neutral',
    hasNotes: !!s.notes,
    notes: s.notes ?? '',
    startsAtLabel: formatDateTimeLabel(s.startsAt),
    endsAtLabel: formatDateTimeLabel(s.endsAt),
    inWindow: isInWindow(s.startsAt, s.endsAt, new Date().toISOString()),
  }
}

export function toUpsellSuggestionView(s: UpsellSuggestion): UpsellSuggestionView {
  return {
    id: s.id,
    suggestionNumber: s.suggestionNumber,
    rule: s.rule,
    ruleLabel: formatUpsellRule(s.rule),
    ruleTone: upsellRuleTone(s.rule),
    sourceSku: s.sourceSku,
    targetSku: s.targetSku,
    priceDeltaLabel: formatPriceAmount(s.priceDelta, s.priceDeltaCurrency),
    priceDeltaCurrency: s.priceDeltaCurrency,
    valueProposition: s.valueProposition,
    additionalValueLabel: formatPriceAmount(s.additionalValue, s.priceDeltaCurrency),
    conversionRateLabel: formatPercent(s.conversionRate),
    priority: s.priority,
    active: s.active,
    activeLabel: s.active ? 'Active' : 'Inactive',
    activeTone: s.active ? 'success' : 'neutral',
    minTier: s.minTier ?? null,
    minTierLabel: s.minTier ? formatSegmentTier(s.minTier) : 'Any tier',
    minTierTone: s.minTier ? segmentTierTone(s.minTier) : 'neutral',
    hasNotes: !!s.notes,
    notes: s.notes ?? '',
    startsAtLabel: formatDateTimeLabel(s.startsAt),
    endsAtLabel: formatDateTimeLabel(s.endsAt),
    inWindow: isInWindow(s.startsAt, s.endsAt, new Date().toISOString()),
  }
}

export function toHomePageSlotView(slot: HomePageSlot): HomePageSlotView {
  const inWindow = isInWindow(slot.startsAt, slot.endsAt, new Date().toISOString())
  return {
    id: slot.id,
    slotNumber: slot.slotNumber,
    name: slot.name,
    description: slot.description,
    placement: slot.placement,
    placementLabel: formatPlacement(slot.placement),
    strategy: slot.strategy,
    strategyLabel: formatStrategy(slot.strategy),
    strategyTone: strategyTone(slot.strategy),
    fallbackStrategy: slot.fallbackStrategy,
    fallbackStrategyLabel: formatStrategy(slot.fallbackStrategy),
    maxItems: slot.maxItems,
    segmentCount: slot.segmentIds.length,
    priority: slot.priority,
    priorityLabel: `P${slot.priority}`,
    active: slot.active,
    activeLabel: slot.active ? 'Active' : 'Inactive',
    activeTone: slot.active ? 'success' : 'neutral',
    startsAtLabel: formatDateTimeLabel(slot.startsAt),
    endsAtLabel: formatDateTimeLabel(slot.endsAt),
    inWindow,
    createdAtLabel: formatDateLabel(slot.createdAt),
  }
}

export function toHomePageSlotResultView(result: HomePageSlotResult): HomePageSlotResultView {
  return {
    slotId: result.slot.id,
    slotName: result.slot.name,
    slotNumber: result.slot.slotNumber,
    resolvedStrategy: result.resolvedStrategy,
    resolvedStrategyLabel: formatStrategy(result.resolvedStrategy),
    resolvedStrategyTone: strategyTone(result.resolvedStrategy),
    reason: result.reason,
    itemCount: result.items.length,
    items: result.items.map(toRecommendationItemView),
  }
}

export function toHomePageLayoutView(layout: HomePageLayout): HomePageLayoutView {
  const totalItems = layout.slots.reduce((sum, s) => sum + s.items.length, 0)
  return {
    customerId: layout.customerId ?? null,
    sessionId: layout.sessionId ?? null,
    personalized: layout.personalized,
    personalizedLabel: layout.personalized ? 'Personalized' : 'Generic',
    segmentCount: layout.segments.length,
    slotCount: layout.slots.length,
    totalItemCount: totalItems,
    slots: layout.slots.map(toHomePageSlotResultView),
    generatedAtLabel: formatDateTimeLabel(layout.generatedAt),
  }
}

export function summarizeTab(state: RecommendationState, tab: RecommendationTab): RecommendationSlotSummary {
  if (tab === 'homepage') {
    const active = Object.values(state.slots).filter((s) => s.active).length
    const items = state.homePageLayout ? state.homePageLayout.slots.reduce((sum, s) => sum + s.items.length, 0) : 0
    return { count: Object.keys(state.slots).length, label: `${active} active · ${items} items`, tone: 'info' }
  }
  if (tab === 'cross-sell') {
    const active = Object.values(state.crossSellSuggestions).filter((s) => s.active).length
    return { count: Object.keys(state.crossSellSuggestions).length, label: `${active} active`, tone: 'success' }
  }
  if (tab === 'upsell') {
    const active = Object.values(state.upsellSuggestions).filter((s) => s.active).length
    return { count: Object.keys(state.upsellSuggestions).length, label: `${active} active`, tone: 'success' }
  }
  if (tab === 'segments') {
    const active = Object.values(state.segments).filter((s) => s.active).length
    const total = Object.values(state.segments).reduce((sum, s) => sum + s.memberCount, 0)
    return { count: Object.keys(state.segments).length, label: `${active} active · ${total} members`, tone: 'info' }
  }
  const sets = Object.values(state.sets).length
  return { count: sets, label: `${sets} sets`, tone: 'neutral' }
}
