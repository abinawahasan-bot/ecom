import type {
  CrossSellRule,
  CustomerSegment,
  ProductAttribute,
  ProductCatalog,
  ProductCategory,
  RecommendationItem,
  RecommendationPlacement,
  RecommendationSet,
  RecommendationStrategy,
  UpsellRule,
  UpsellSuggestion,
  HomePageSlot,
  HomePageLayout,
  CrossSellSuggestion,
  CustomerPreference,
  Currency,
} from '@/lib/recommendation'

export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

export type RecommendationTab =
  | 'homepage'
  | 'cross-sell'
  | 'upsell'
  | 'segments'
  | 'sets'

export interface ProductView {
  id: string
  sku: string
  productId: string
  name: string
  description: string
  category: ProductCategory
  categoryLabel: string
  brand: string
  priceLabel: string
  basePrice: number
  baseCurrency: Currency
  attributes: ProductAttribute[]
  tags: string[]
  collections: string[]
  relatedSkus: string[]
  active: boolean
  activeLabel: string
  activeTone: Tone
  launchedAtLabel: string
}

export interface CustomerSegmentView {
  id: string
  code: string
  name: string
  description: string
  priority: number
  active: boolean
  activeLabel: string
  activeTone: Tone
  memberCount: number
  criteriaCount: number
  criteriaLabel: string
  priorityLabel: string
  createdAtLabel: string
}

export interface CustomerPreferenceView {
  customerId: string
  favoriteCategories: ProductCategory[]
  preferredBrands: string[]
  preferredAttributes: string[]
  priceRangeMinLabel: string
  priceRangeMaxLabel: string
  priceRangeLabel: string
  totalPurchases: number
  totalSpentLabel: string
  segmentCount: number
  optedInPersonalization: boolean
  optedInLabel: string
  optedInTone: Tone
  lastActiveAtLabel: string
}

export interface RecommendationItemView {
  id: string
  setId: string
  sku: string
  rank: number
  scoreLabel: string
  reason: string
  reasonCode: string
  confidenceLabel: string
  confidenceTone: Tone
  shown: boolean
  clicked: boolean
  added: boolean
  purchased: boolean
  engagementLabel: string
  engagementTone: Tone
  createdAtLabel: string
}

export interface RecommendationSetView {
  id: string
  setNumber: string
  strategy: RecommendationStrategy
  strategyLabel: string
  strategyTone: Tone
  context: string
  contextLabel: string
  placement: RecommendationPlacement
  placementLabel: string
  customerId: string | null
  sessionId: string | null
  items: RecommendationItemView[]
  totalItems: number
  generatedAtLabel: string
  expiresAtLabel: string
  algorithm: string
  isExpired: boolean
  expiredLabel: string
  expiredTone: Tone
}

export interface CrossSellSuggestionView {
  id: string
  suggestionNumber: string
  rule: CrossSellRule
  ruleLabel: string
  ruleTone: Tone
  sourceSku: string
  targetSku: string
  confidenceLabel: string
  confidenceTone: Tone
  coOccurrenceCount: number
  totalOrders: number
  conversionRateLabel: string
  priority: number
  active: boolean
  activeLabel: string
  activeTone: Tone
  hasNotes: boolean
  notes: string
  startsAtLabel: string
  endsAtLabel: string
  inWindow: boolean
}

export interface UpsellSuggestionView {
  id: string
  suggestionNumber: string
  rule: UpsellRule
  ruleLabel: string
  ruleTone: Tone
  sourceSku: string
  targetSku: string
  priceDeltaLabel: string
  priceDeltaCurrency: Currency
  valueProposition: string
  additionalValueLabel: string
  conversionRateLabel: string
  priority: number
  active: boolean
  activeLabel: string
  activeTone: Tone
  minTier: 'bronze' | 'silver' | 'gold' | 'platinum' | null
  minTierLabel: string
  minTierTone: Tone
  hasNotes: boolean
  notes: string
  startsAtLabel: string
  endsAtLabel: string
  inWindow: boolean
}

export interface HomePageSlotView {
  id: string
  slotNumber: string
  name: string
  description: string
  placement: RecommendationPlacement
  placementLabel: string
  strategy: RecommendationStrategy
  strategyLabel: string
  strategyTone: Tone
  fallbackStrategy: RecommendationStrategy
  fallbackStrategyLabel: string
  maxItems: number
  segmentCount: number
  priority: number
  priorityLabel: string
  active: boolean
  activeLabel: string
  activeTone: Tone
  startsAtLabel: string
  endsAtLabel: string
  inWindow: boolean
  createdAtLabel: string
}

export interface HomePageSlotResultView {
  slotId: string
  slotName: string
  slotNumber: string
  resolvedStrategy: RecommendationStrategy
  resolvedStrategyLabel: string
  resolvedStrategyTone: Tone
  reason: string
  itemCount: number
  items: RecommendationItemView[]
}

export interface HomePageLayoutView {
  customerId: string | null
  sessionId: string | null
  personalized: boolean
  personalizedLabel: string
  segmentCount: number
  slotCount: number
  totalItemCount: number
  slots: HomePageSlotResultView[]
  generatedAtLabel: string
}

export interface RecommendationState {
  activeTab: RecommendationTab
  selectedSetId: string | null
  selectedCrossSellId: string | null
  selectedUpsellId: string | null
  selectedSegmentId: string | null
  selectedSlotId: string | null
  products: Record<string, ProductCatalog>
  segments: Record<string, CustomerSegment>
  preferences: Record<string, CustomerPreference>
  sets: Record<string, RecommendationSet>
  crossSellSuggestions: Record<string, CrossSellSuggestion>
  upsellSuggestions: Record<string, UpsellSuggestion>
  slots: Record<string, HomePageSlot>
  homePageLayout: HomePageLayout | null
  hydrated: boolean
}

export type RecommendationAction =
  | { type: 'SET_ACTIVE_TAB'; tab: RecommendationTab }
  | { type: 'SELECT_SET'; id: string | null }
  | { type: 'SELECT_CROSS_SELL'; id: string | null }
  | { type: 'SELECT_UPSELL'; id: string | null }
  | { type: 'SELECT_SEGMENT'; id: string | null }
  | { type: 'SELECT_SLOT'; id: string | null }
  | { type: 'SET_PRODUCTS'; products: ProductCatalog[] }
  | { type: 'SET_SEGMENTS'; segments: CustomerSegment[] }
  | { type: 'SET_PREFERENCES'; preferences: CustomerPreference[] }
  | { type: 'SET_SETS'; sets: RecommendationSet[] }
  | { type: 'SET_CROSS_SELL'; crossSellSuggestions: CrossSellSuggestion[] }
  | { type: 'SET_UPSELL'; upsellSuggestions: UpsellSuggestion[] }
  | { type: 'SET_SLOTS'; slots: HomePageSlot[] }
  | { type: 'SET_HOME_PAGE_LAYOUT'; layout: HomePageLayout }
  | { type: 'UPSERT_PRODUCT'; product: ProductCatalog }
  | { type: 'UPSERT_SEGMENT'; segment: CustomerSegment }
  | { type: 'UPSERT_PREFERENCE'; preference: CustomerPreference }
  | { type: 'UPSERT_SET'; set: RecommendationSet; items: RecommendationItem[] }
  | { type: 'UPSERT_CROSS_SELL'; crossSell: CrossSellSuggestion }
  | { type: 'UPSERT_UPSELL'; upsell: UpsellSuggestion }
  | { type: 'UPSERT_SLOT'; slot: HomePageSlot }
  | { type: 'HYDRATE'; state: Partial<RecommendationState> }
  | { type: 'RESET' }

export type RecommendationSlotSummary = {
  count: number
  label: string
  tone: Tone
}
