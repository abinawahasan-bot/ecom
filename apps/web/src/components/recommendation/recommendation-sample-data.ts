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

export const recommendationSampleProducts: ProductCatalog[] = [
  {
    id: 'p_001', sku: 'SKU-CT-M-RED', productId: 'p_tee', name: 'Cotton Tee', description: 'Classic mercerized cotton tee with reinforced shoulder seam.',
    category: 'tees', brand: 'MERIDIAN',
    basePrice: 4500, baseCurrency: 'USD',
    attributes: ['core', 'bestseller'], tags: ['summer', 'essential'], collections: ['core-collection', 'staff-pick'],
    relatedSkus: ['SKU-CT-L-BLU', 'SKU-CT-S-WHT'],
    launchedAt: '2025-01-01T00:00:00Z', active: true,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-02-01T00:00:00Z',
  },
  {
    id: 'p_002', sku: 'SKU-CT-L-BLU', productId: 'p_tee', name: 'Cotton Tee', description: 'L-blue cotton tee, garment-dyed for a soft hand.',
    category: 'tees', brand: 'MERIDIAN',
    basePrice: 4500, baseCurrency: 'USD',
    attributes: ['core'], tags: ['summer'], collections: ['core-collection'],
    relatedSkus: ['SKU-CT-M-RED', 'SKU-CT-S-WHT'],
    launchedAt: '2025-01-01T00:00:00Z', active: true,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-02-01T00:00:00Z',
  },
  {
    id: 'p_003', sku: 'SKU-HD-M-BLK', productId: 'p_hoodie', name: 'Merino Hoodie', description: 'Mid-weight merino hoodie with kangaroo pocket.',
    category: 'outerwear', brand: 'MERIDIAN',
    basePrice: 18900, baseCurrency: 'USD',
    attributes: ['premium', 'sustainable'], tags: ['fall', 'merino'], collections: ['premium'],
    relatedSkus: ['SKU-CT-M-RED'],
    launchedAt: '2025-01-05T00:00:00Z', active: true,
    createdAt: '2025-01-05T00:00:00Z', updatedAt: '2025-02-05T00:00:00Z',
  },
  {
    id: 'p_004', sku: 'SKU-JN-32-IND', productId: 'p_jeans', name: 'Selvedge Jeans', description: 'Japanese selvedge denim, slim straight leg.',
    category: 'denim', brand: 'MERIDIAN',
    basePrice: 28500, baseCurrency: 'USD',
    attributes: ['premium', 'handcrafted'], tags: ['denim', 'selvedge'], collections: ['premium'],
    relatedSkus: ['SKU-BL-M-NAT'],
    launchedAt: '2025-01-10T00:00:00Z', active: true,
    createdAt: '2025-01-10T00:00:00Z', updatedAt: '2025-02-10T00:00:00Z',
  },
  {
    id: 'p_005', sku: 'SKU-CP-OS-OLV', productId: 'p_cap', name: 'Field Cap', description: 'Six-panel cap in washed olive canvas.',
    category: 'headwear', brand: 'MERIDIAN',
    basePrice: 6500, baseCurrency: 'USD',
    attributes: ['core'], tags: ['accessory'], collections: ['accessories'],
    relatedSkus: ['SKU-CT-M-RED', 'SKU-JN-32-IND'],
    launchedAt: '2025-01-15T00:00:00Z', active: true,
    createdAt: '2025-01-15T00:00:00Z', updatedAt: '2025-02-15T00:00:00Z',
  },
  {
    id: 'p_006', sku: 'SKU-SK-M-WHT', productId: 'p_socks', name: 'Merino Socks', description: 'Ribbed merino-blend crew socks.',
    category: 'accessories', brand: 'MERIDIAN',
    basePrice: 2200, baseCurrency: 'USD',
    attributes: ['sustainable'], tags: ['accessory', 'merino'], collections: ['accessories'],
    relatedSkus: ['SKU-HD-M-BLK'],
    launchedAt: '2025-01-20T00:00:00Z', active: true,
    createdAt: '2025-01-20T00:00:00Z', updatedAt: '2025-02-20T00:00:00Z',
  },
]

export const recommendationSampleSegments: CustomerSegment[] = [
  {
    id: 'seg_001', code: 'SEG-VIP', name: 'VIP customers', description: 'High-spend repeat customers',
    criteria: [
      { type: 'lifetime_spend_min', value: 200000 },
      { type: 'purchase_count_min', value: 5 },
    ],
    active: true, priority: 10, memberCount: 142,
    createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-02-01T00:00:00Z',
  },
  {
    id: 'seg_002', code: 'SEG-NEW', name: 'New customers', description: 'First-time visitors in their first 30 days',
    criteria: [{ type: 'last_purchase_within_days', value: 30 }],
    active: true, priority: 50, memberCount: 580,
    createdAt: '2025-01-05T00:00:00Z', updatedAt: '2025-02-05T00:00:00Z',
  },
  {
    id: 'seg_003', code: 'SEG-LOYAL-PLATINUM', name: 'Platinum loyalists', description: 'Customers in the platinum loyalty tier',
    criteria: [{ type: 'loyalty_tier', value: 'platinum' }],
    active: true, priority: 5, memberCount: 38,
    createdAt: '2025-01-08T00:00:00Z', updatedAt: '2025-02-08T00:00:00Z',
  },
  {
    id: 'seg_004', code: 'SEG-DORMANT', name: 'Dormant customers', description: 'No purchases in the last 90 days',
    criteria: [{ type: 'last_purchase_within_days', value: 90 }],
    active: false, priority: 80, memberCount: 215,
    createdAt: '2025-01-10T00:00:00Z', updatedAt: '2025-02-10T00:00:00Z',
  },
]

export const recommendationSamplePreferences: CustomerPreference[] = [
  {
    customerId: 'cust_001', favoriteCategories: ['tees', 'denim'], preferredBrands: ['MERIDIAN'],
    preferredAttributes: ['premium', 'sustainable'], priceRangeMin: 0, priceRangeMax: 50000,
    preferredCurrency: 'USD', totalPurchases: 12, totalSpent: 84500,
    lastActiveAt: '2025-06-01T10:00:00Z', segmentIds: ['seg_001', 'seg_003'],
    optedInPersonalization: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-06-01T10:00:00Z',
  },
  {
    customerId: 'cust_002', favoriteCategories: ['outerwear'], preferredBrands: ['MERIDIAN'],
    preferredAttributes: ['sustainable'], priceRangeMin: 0, priceRangeMax: 30000,
    preferredCurrency: 'USD', totalPurchases: 3, totalSpent: 12300,
    lastActiveAt: '2025-05-15T12:00:00Z', segmentIds: ['seg_002'],
    optedInPersonalization: true, createdAt: '2025-02-01T00:00:00Z', updatedAt: '2025-05-15T12:00:00Z',
  },
]

export const recommendationSampleCrossSell: CrossSellSuggestion[] = [
  {
    id: 'xs_001', suggestionNumber: 'CS-000001', rule: 'frequently_bought_together',
    sourceSku: 'SKU-CT-M-RED', targetSku: 'SKU-JN-32-IND',
    confidence: 0.85, coOccurrenceCount: 248, totalOrders: 312, conversionRate: 0.42,
    active: true, priority: 10, notes: 'Top combo in Q2',
    createdAt: '2025-02-01T00:00:00Z', updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'xs_002', suggestionNumber: 'CS-000002', rule: 'complementary_category',
    sourceSku: 'SKU-CT-M-RED', targetSku: 'SKU-CP-OS-OLV',
    confidence: 0.62, coOccurrenceCount: 144, totalOrders: 220, conversionRate: 0.31,
    active: true, priority: 30,
    createdAt: '2025-02-05T00:00:00Z', updatedAt: '2025-04-05T00:00:00Z',
  },
  {
    id: 'xs_003', suggestionNumber: 'CS-000003', rule: 'bundle_suggestion',
    sourceSku: 'SKU-HD-M-BLK', targetSku: 'SKU-SK-M-WHT',
    confidence: 0.45, coOccurrenceCount: 88, totalOrders: 140, conversionRate: 0.22,
    active: true, priority: 50, notes: 'Seasonal bundle — winter',
    startsAt: '2025-10-01T00:00:00Z', endsAt: '2026-03-31T00:00:00Z',
    createdAt: '2025-02-10T00:00:00Z', updatedAt: '2025-04-10T00:00:00Z',
  },
]

export const recommendationSampleUpsell: UpsellSuggestion[] = [
  {
    id: 'us_001', suggestionNumber: 'US-000001', rule: 'price_tier_upgrade',
    sourceSku: 'SKU-CT-M-RED', targetSku: 'SKU-HD-M-BLK',
    priceDelta: 14400, priceDeltaCurrency: 'USD',
    valueProposition: 'Upgrade to the merino hoodie for cooler evenings',
    additionalValue: 12000, conversionRate: 0.18,
    active: true, priority: 20, minTier: 'silver',
    createdAt: '2025-02-01T00:00:00Z', updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'us_002', suggestionNumber: 'US-000002', rule: 'premium_variant',
    sourceSku: 'SKU-CT-M-RED', targetSku: 'SKU-HD-M-BLK',
    priceDelta: 14400, priceDeltaCurrency: 'USD',
    valueProposition: 'Premium merino variant with hand-finished seams',
    additionalValue: 20000, conversionRate: 0.12,
    active: true, priority: 30, minTier: 'gold',
    notes: 'For platinum members only — gated promotion',
    createdAt: '2025-02-05T00:00:00Z', updatedAt: '2025-04-05T00:00:00Z',
  },
  {
    id: 'us_003', suggestionNumber: 'US-000003', rule: 'accessory_addon',
    sourceSku: 'SKU-JN-32-IND', targetSku: 'SKU-BL-M-NAT',
    priceDelta: 12000, priceDeltaCurrency: 'USD',
    valueProposition: 'Add a merino base layer for the cold season',
    additionalValue: 15000, conversionRate: 0.09,
    active: false, priority: 60,
    createdAt: '2025-02-10T00:00:00Z', updatedAt: '2025-04-10T00:00:00Z',
  },
]

export const recommendationSampleSlots: HomePageSlot[] = [
  {
    id: 'hps_001', slotNumber: 'HPS-000001', name: 'Hero rail', description: 'Top hero recommendation rail',
    placement: 'homepage_hero', strategy: 'trending', fallbackStrategy: 'best_selling',
    maxItems: 8, segmentIds: [], priority: 10, active: true,
    createdAt: '2025-02-01T00:00:00Z', updatedAt: '2025-04-01T00:00:00Z',
  },
  {
    id: 'hps_002', slotNumber: 'HPS-000002', name: 'Personalized for you', description: 'Personalized rail driven by segments',
    placement: 'homepage_personalized', strategy: 'personalized', fallbackStrategy: 'trending',
    maxItems: 6, segmentIds: ['seg_001', 'seg_003'], priority: 20, active: true,
    createdAt: '2025-02-05T00:00:00Z', updatedAt: '2025-04-05T00:00:00Z',
  },
  {
    id: 'hps_003', slotNumber: 'HPS-000003', name: 'New arrivals', description: 'New arrivals rail',
    placement: 'homepage_new_arrivals', strategy: 'new_arrivals', fallbackStrategy: 'trending',
    maxItems: 6, segmentIds: [], priority: 30, active: true,
    createdAt: '2025-02-10T00:00:00Z', updatedAt: '2025-04-10T00:00:00Z',
  },
  {
    id: 'hps_004', slotNumber: 'HPS-000004', name: 'Cross-sell rail', description: 'Cross-sell suggestions on product detail',
    placement: 'product_detail_cross_sell', strategy: 'frequently_bought_together', fallbackStrategy: 'best_selling',
    maxItems: 4, segmentIds: [], priority: 40, active: false,
    createdAt: '2025-02-12T00:00:00Z', updatedAt: '2025-04-12T00:00:00Z',
  },
]

export const recommendationSampleSets: RecommendationSet[] = [
  {
    id: 'rset_001', setNumber: 'RSET-000001',
    strategy: 'trending', context: 'homepage', placement: 'homepage_hero',
    sessionId: 'sess_001',
    items: [], totalItems: 0, generatedAt: '2025-06-01T10:00:00Z', expiresAt: '2025-06-02T10:00:00Z',
    algorithm: 'v1',
  },
  {
    id: 'rset_002', setNumber: 'RSET-000002',
    strategy: 'personalized', context: 'homepage', placement: 'homepage_personalized',
    customerId: 'cust_001',
    items: [], totalItems: 0, generatedAt: '2025-06-01T10:00:00Z', expiresAt: '2025-06-02T10:00:00Z',
    algorithm: 'hybrid-v2',
  },
]

export const recommendationSampleSetItems: RecommendationItem[] = [
  { id: 'rit_001', setId: 'rset_001', sku: 'SKU-HD-M-BLK', rank: 1, score: 0.92, reason: 'Trending this week', reasonCode: 'trending', confidence: 0.88, shown: true, clicked: true, added: false, purchased: false, createdAt: '2025-06-01T10:00:00Z' },
  { id: 'rit_002', setId: 'rset_001', sku: 'SKU-JN-32-IND', rank: 2, score: 0.85, reason: 'Bestseller in denim', reasonCode: 'bestseller', confidence: 0.81, shown: true, clicked: false, added: false, purchased: false, createdAt: '2025-06-01T10:00:00Z' },
  { id: 'rit_003', setId: 'rset_001', sku: 'SKU-CT-L-BLU', rank: 3, score: 0.71, reason: 'New in store', reasonCode: 'new_arrival', confidence: 0.65, shown: false, clicked: false, added: false, purchased: false, createdAt: '2025-06-01T10:00:00Z' },
  { id: 'rit_004', setId: 'rset_002', sku: 'SKU-HD-M-BLK', rank: 1, score: 0.95, reason: 'Matches your premium preference', reasonCode: 'personalized', confidence: 0.9, shown: true, clicked: true, added: true, purchased: false, createdAt: '2025-06-01T10:00:00Z' },
  { id: 'rit_005', setId: 'rset_002', sku: 'SKU-JN-32-IND', rank: 2, score: 0.84, reason: 'Matches your denim affinity', reasonCode: 'category_match', confidence: 0.78, shown: true, clicked: true, added: false, purchased: true, createdAt: '2025-06-01T10:00:00Z' },
]

export const recommendationSampleHomePageLayout: HomePageLayout = {
  customerId: 'cust_001', personalized: true,
  segments: [recommendationSampleSegments[0]!, recommendationSampleSegments[2]!],
  slots: [
    {
      slot: recommendationSampleSlots[0]!,
      items: [recommendationSampleSetItems[0]!, recommendationSampleSetItems[1]!],
      resolvedStrategy: 'trending',
      reason: 'Direct match',
    },
    {
      slot: recommendationSampleSlots[1]!,
      items: [recommendationSampleSetItems[3]!, recommendationSampleSetItems[4]!],
      resolvedStrategy: 'personalized',
      reason: 'Direct match',
    },
  ],
  generatedAt: '2025-06-01T10:00:00Z',
}
