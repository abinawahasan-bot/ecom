export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD'

export type RecommendationStrategy =
  | 'collaborative_filtering'
  | 'content_based'
  | 'trending'
  | 'best_selling'
  | 'new_arrivals'
  | 'frequently_bought_together'
  | 'customers_also_viewed'
  | 'personalized'
  | 'hybrid'

export type RecommendationContext =
  | 'homepage'
  | 'product_detail'
  | 'cart'
  | 'checkout'
  | 'search_results'
  | 'category_page'
  | 'email'
  | 'post_purchase'
  | 'abandoned_cart'

export type RecommendationPlacement =
  | 'homepage_hero'
  | 'homepage_personalized'
  | 'homepage_trending'
  | 'homepage_new_arrivals'
  | 'product_detail_cross_sell'
  | 'product_detail_upsell'
  | 'product_detail_related'
  | 'cart_cross_sell'
  | 'cart_upsell'
  | 'checkout_last_chance'
  | 'search_related'
  | 'category_top_sellers'
  | 'email_cross_sell'
  | 'email_recommendations'

export type CrossSellRule = 'frequently_bought_together' | 'complementary_category' | 'customers_also_bought' | 'category_affinity' | 'bundle_suggestion'

export type UpsellRule =
  | 'price_tier_upgrade'
  | 'premium_variant'
  | 'larger_size'
  | 'extended_warranty'
  | 'accessory_addon'
  | 'bundle_upgrade'
  | 'free_shipping_threshold'
  | 'loyalty_tier_unlock'

export type ProductCategory = 'apparel' | 'footwear' | 'accessories' | 'outerwear' | 'denim' | 'knitwear' | 'shirts' | 'tees' | 'headwear' | 'bags' | 'lifestyle'

export type ProductAttribute = 'premium' | 'sustainable' | 'limited_edition' | 'new_arrival' | 'bestseller' | 'staff_pick' | 'eco_friendly' | 'organic' | 'handcrafted' | 'core'

export interface ProductCatalog {
  id: string
  sku: string
  productId: string
  name: string
  description: string
  category: ProductCategory
  subcategory?: string
  brand: string
  basePrice: number
  baseCurrency: Currency
  attributes: ProductAttribute[]
  tags: string[]
  collections: string[]
  relatedSkus: string[]
  imageUrl?: string
  active: boolean
  launchedAt: string
  createdAt: string
  updatedAt: string
}

export interface CustomerInteraction {
  id: string
  customerId: string
  sessionId?: string
  sku: string
  type: 'view' | 'add_to_cart' | 'remove_from_cart' | 'purchase' | 'wishlist' | 'review' | 'search_click' | 'refund'
  weight: number
  context: RecommendationContext
  metadata?: Record<string, string | number | boolean | undefined>
  occurredAt: string
}

export interface CustomerPreference {
  customerId: string
  favoriteCategories: ProductCategory[]
  preferredBrands: string[]
  preferredAttributes: ProductAttribute[]
  priceRangeMin: number
  priceRangeMax: number
  preferredCurrency: Currency
  totalPurchases: number
  totalSpent: number
  lastActiveAt: string
  segmentIds: string[]
  optedInPersonalization: boolean
  createdAt: string
  updatedAt: string
}

export interface CustomerSegment {
  id: string
  code: string
  name: string
  description: string
  criteria: SegmentCriterion[]
  active: boolean
  priority: number
  memberCount: number
  createdAt: string
  updatedAt: string
}

export type SegmentCriterion =
  | { type: 'lifetime_spend_min'; value: number }
  | { type: 'lifetime_spend_range'; min: number; max: number }
  | { type: 'purchase_count_min'; value: number }
  | { type: 'last_purchase_within_days'; value: number }
  | { type: 'category_affinity'; category: ProductCategory }
  | { type: 'brand_affinity'; brand: string }
  | { type: 'attribute_preference'; attribute: ProductAttribute }
  | { type: 'loyalty_tier'; value: 'bronze' | 'silver' | 'gold' | 'platinum' }

export interface RecommendationSet {
  id: string
  setNumber: string
  strategy: RecommendationStrategy
  context: RecommendationContext
  placement: RecommendationPlacement
  customerId?: string
  sessionId?: string
  items: RecommendationItem[]
  totalItems: number
  generatedAt: string
  expiresAt: string
  algorithm: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface RecommendationItem {
  id: string
  setId: string
  sku: string
  rank: number
  score: number
  reason: string
  reasonCode: 'co_purchase' | 'similar_content' | 'trending' | 'personalized' | 'category_match' | 'price_match' | 'tier_upgrade' | 'bundle' | 'new_arrival' | 'bestseller'
  confidence: number
  shown: boolean
  clicked: boolean
  added: boolean
  purchased: boolean
  createdAt: string
}

export interface CrossSellSuggestion {
  id: string
  suggestionNumber: string
  rule: CrossSellRule
  sourceSku: string
  targetSku: string
  confidence: number
  coOccurrenceCount: number
  totalOrders: number
  conversionRate: number
  active: boolean
  priority: number
  notes?: string
  startsAt?: string
  endsAt?: string
  createdAt: string
  updatedAt: string
}

export interface UpsellSuggestion {
  id: string
  suggestionNumber: string
  rule: UpsellRule
  sourceSku: string
  targetSku: string
  priceDelta: number
  priceDeltaCurrency: Currency
  valueProposition: string
  additionalValue: number
  conversionRate: number
  active: boolean
  priority: number
  minTier?: 'bronze' | 'silver' | 'gold' | 'platinum'
  notes?: string
  startsAt?: string
  endsAt?: string
  createdAt: string
  updatedAt: string
}

export interface HomePageSlot {
  id: string
  slotNumber: string
  name: string
  description: string
  placement: RecommendationPlacement
  strategy: RecommendationStrategy
  maxItems: number
  segmentIds: string[]
  fallbackStrategy: RecommendationStrategy
  active: boolean
  priority: number
  startsAt?: string
  endsAt?: string
  createdAt: string
  updatedAt: string
}

export interface HomePageLayout {
  customerId?: string
  sessionId?: string
  segments: CustomerSegment[]
  slots: HomePageSlotResult[]
  generatedAt: string
  personalized: boolean
}

export interface HomePageSlotResult {
  slot: HomePageSlot
  items: RecommendationItem[]
  resolvedStrategy: RecommendationStrategy
  reason: string
}

export interface RecommendationEvent {
  id: string
  setId: string
  itemId: string
  customerId?: string
  sessionId?: string
  action: 'impression' | 'click' | 'add_to_cart' | 'purchase' | 'dismiss'
  occurredAt: string
}

export interface RecommendationStore {
  catalog: Map<string, ProductCatalog>
  interactions: Map<string, CustomerInteraction>
  preferences: Map<string, CustomerPreference>
  segments: Map<string, CustomerSegment>
  recommendationSets: Map<string, RecommendationSet>
  recommendationItems: Map<string, RecommendationItem>
  crossSellSuggestions: Map<string, CrossSellSuggestion>
  upsellSuggestions: Map<string, UpsellSuggestion>
  homePageSlots: Map<string, HomePageSlot>
  events: Map<string, RecommendationEvent>
  catalogSequence: number
  interactionSequence: number
  preferenceSequence: number
  segmentSequence: number
  setSequence: number
  itemSequence: number
  crossSellSequence: number
  upsellSequence: number
  slotSequence: number
  eventSequence: number
  auditLog: RecommendationAuditEntry[]
}

export interface RecommendationAuditEntry {
  id: string
  type: string
  payload: unknown
  occurredAt: string
}

export interface CreateProductCatalogInput {
  sku: string
  productId: string
  name: string
  description: string
  category: ProductCategory
  subcategory?: string
  brand: string
  basePrice: number
  baseCurrency: Currency
  attributes: ProductAttribute[]
  tags: string[]
  collections: string[]
  relatedSkus: string[]
  imageUrl?: string
  launchedAt?: string
}

export interface UpdateProductCatalogInput {
  name?: string
  description?: string
  category?: ProductCategory
  subcategory?: string
  brand?: string
  basePrice?: number
  baseCurrency?: Currency
  attributes?: ProductAttribute[]
  tags?: string[]
  collections?: string[]
  relatedSkus?: string[]
  imageUrl?: string
  active?: boolean
}

export interface RecordInteractionInput {
  customerId: string
  sessionId?: string
  sku: string
  type: CustomerInteraction['type']
  context: RecommendationContext
  weight?: number
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface UpsertPreferenceInput {
  customerId: string
  favoriteCategories?: ProductCategory[]
  preferredBrands?: string[]
  preferredAttributes?: ProductAttribute[]
  priceRangeMin?: number
  priceRangeMax?: number
  preferredCurrency?: Currency
  optedInPersonalization?: boolean
}

export interface CreateSegmentInput {
  code: string
  name: string
  description: string
  criteria: SegmentCriterion[]
  priority?: number
}

export interface UpdateSegmentInput {
  name?: string
  description?: string
  criteria?: SegmentCriterion[]
  active?: boolean
  priority?: number
}

export interface CreateCrossSellInput {
  rule: CrossSellRule
  sourceSku: string
  targetSku: string
  confidence?: number
  coOccurrenceCount?: number
  totalOrders?: number
  conversionRate?: number
  priority?: number
  notes?: string
  startsAt?: string
  endsAt?: string
}

export interface UpdateCrossSellInput {
  confidence?: number
  coOccurrenceCount?: number
  totalOrders?: number
  conversionRate?: number
  active?: boolean
  priority?: number
  notes?: string
  startsAt?: string
  endsAt?: string
}

export interface CreateUpsellInput {
  rule: UpsellRule
  sourceSku: string
  targetSku: string
  priceDelta: number
  priceDeltaCurrency: Currency
  valueProposition: string
  additionalValue?: number
  conversionRate?: number
  priority?: number
  minTier?: 'bronze' | 'silver' | 'gold' | 'platinum'
  notes?: string
  startsAt?: string
  endsAt?: string
}

export interface UpdateUpsellInput {
  priceDelta?: number
  valueProposition?: string
  additionalValue?: number
  conversionRate?: number
  active?: boolean
  priority?: number
  minTier?: 'bronze' | 'silver' | 'gold' | 'platinum'
  notes?: string
  startsAt?: string
  endsAt?: string
}

export interface CreateHomePageSlotInput {
  name: string
  description: string
  placement: RecommendationPlacement
  strategy: RecommendationStrategy
  maxItems: number
  segmentIds: string[]
  fallbackStrategy: RecommendationStrategy
  priority?: number
  startsAt?: string
  endsAt?: string
}

export interface UpdateHomePageSlotInput {
  name?: string
  description?: string
  placement?: RecommendationPlacement
  strategy?: RecommendationStrategy
  maxItems?: number
  segmentIds?: string[]
  fallbackStrategy?: RecommendationStrategy
  active?: boolean
  priority?: number
  startsAt?: string
  endsAt?: string
}

export interface GenerateRecommendationsInput {
  customerId?: string
  sessionId?: string
  strategy: RecommendationStrategy
  context: RecommendationContext
  placement: RecommendationPlacement
  sourceSku?: string
  categoryFilter?: ProductCategory
  brandFilter?: string
  maxItems?: number
  metadata?: Record<string, string | number | boolean | undefined>
}
