import type {
  CrossSellSuggestion,
  CustomerPreference,
  CustomerSegment,
  HomePageLayout,
  HomePageSlot,
  ProductCatalog,
  RecommendationItem,
  RecommendationSet,
  UpsellSuggestion,
} from '@/lib/recommendation'

export function buildProduct(overrides: Partial<ProductCatalog> = {}): ProductCatalog {
  return {
    id: 'p_test_1', sku: 'SKU-TEST-1', productId: 'p_test', name: 'Test Tee', description: 'Test description',
    category: 'tees', brand: 'TEST', basePrice: 4500, baseCurrency: 'USD',
    attributes: [], tags: [], collections: [], relatedSkus: [],
    launchedAt: '2025-01-01T00:00:00Z', active: true,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildSegment(overrides: Partial<CustomerSegment> = {}): CustomerSegment {
  return {
    id: 'seg_test_1', code: 'SEG-TEST', name: 'Test segment', description: 'Test segment description',
    criteria: [{ type: 'lifetime_spend_min', value: 10000 }],
    active: true, priority: 50, memberCount: 0,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildPreference(overrides: Partial<CustomerPreference> = {}): CustomerPreference {
  return {
    customerId: 'cust_test_1', favoriteCategories: [], preferredBrands: [],
    preferredAttributes: [], priceRangeMin: 0, priceRangeMax: 10000,
    preferredCurrency: 'USD', totalPurchases: 0, totalSpent: 0,
    lastActiveAt: '2025-01-01T00:00:00Z', segmentIds: [],
    optedInPersonalization: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildCrossSell(overrides: Partial<CrossSellSuggestion> = {}): CrossSellSuggestion {
  return {
    id: 'xs_test_1', suggestionNumber: 'CS-TEST-1', rule: 'frequently_bought_together',
    sourceSku: 'A', targetSku: 'B',
    confidence: 0.5, coOccurrenceCount: 100, totalOrders: 200, conversionRate: 0.25,
    active: true, priority: 50,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildUpsell(overrides: Partial<UpsellSuggestion> = {}): UpsellSuggestion {
  return {
    id: 'us_test_1', suggestionNumber: 'US-TEST-1', rule: 'price_tier_upgrade',
    sourceSku: 'A', targetSku: 'B',
    priceDelta: 10000, priceDeltaCurrency: 'USD',
    valueProposition: 'Better quality',
    additionalValue: 15000, conversionRate: 0.18,
    active: true, priority: 50,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildSlot(overrides: Partial<HomePageSlot> = {}): HomePageSlot {
  return {
    id: 'hps_test_1', slotNumber: 'HPS-TEST-1', name: 'Test slot', description: 'Test slot description',
    placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling',
    maxItems: 6, segmentIds: [], priority: 50, active: true,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-15T00:00:00Z',
    ...overrides,
  }
}

export function buildSet(overrides: Partial<RecommendationSet> = {}): RecommendationSet {
  return {
    id: 'rset_test_1', setNumber: 'RSET-TEST-1',
    strategy: 'trending', context: 'homepage', placement: 'homepage_hero',
    items: [], totalItems: 0, generatedAt: '2025-06-01T10:00:00Z', expiresAt: '2025-06-02T10:00:00Z',
    algorithm: 'v1',
    ...overrides,
  }
}

export function buildSetItem(overrides: Partial<RecommendationItem> = {}): RecommendationItem {
  return {
    id: 'rit_test_1', setId: 'rset_test_1', sku: 'SKU-TEST-1', rank: 1,
    score: 0.8, reason: 'Test reason', reasonCode: 'trending', confidence: 0.7,
    shown: false, clicked: false, added: false, purchased: false,
    createdAt: '2025-06-01T10:00:00Z',
    ...overrides,
  }
}

export function buildHomePageLayout(overrides: Partial<HomePageLayout> = {}): HomePageLayout {
  return {
    sessionId: 'sess_test_1', personalized: false,
    segments: [], slots: [],
    generatedAt: '2025-06-01T10:00:00Z',
    ...overrides,
  }
}
