import { describe, expect, it } from 'vitest'
import { RECOMMENDATION_CONFIG } from './recommendation-config'

describe('RECOMMENDATION_CONFIG', () => {
  it('has expected default prefixes', () => {
    expect(RECOMMENDATION_CONFIG.defaultCatalogPrefix).toBe('SKU')
    expect(RECOMMENDATION_CONFIG.defaultSetPrefix).toBe('RSET')
    expect(RECOMMENDATION_CONFIG.defaultCrossSellPrefix).toBe('CS')
    expect(RECOMMENDATION_CONFIG.defaultUpsellPrefix).toBe('US')
  })

  it('enforces unique codes and active audit log', () => {
    expect(RECOMMENDATION_CONFIG.enforceUniqueCatalogSkus).toBe(true)
    expect(RECOMMENDATION_CONFIG.enforceUniqueSegmentCodes).toBe(true)
    expect(RECOMMENDATION_CONFIG.enableAuditLog).toBe(true)
  })

  it('has positive code lengths', () => {
    expect(RECOMMENDATION_CONFIG.catalogCodeLength).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.setCodeLength).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.crossSellCodeLength).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.upsellCodeLength).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.slotCodeLength).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.segmentCodeLength).toBeGreaterThan(0)
  })

  it('has reasonable TTL and max items', () => {
    expect(RECOMMENDATION_CONFIG.defaultRecommendationTtlMinutes).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.defaultMaxItemsPerSet).toBeGreaterThan(0)
  })

  it('has positive default weights for interaction types', () => {
    expect(RECOMMENDATION_CONFIG.defaultPurchaseWeight).toBeGreaterThan(RECOMMENDATION_CONFIG.defaultViewWeight)
    expect(RECOMMENDATION_CONFIG.defaultAddToCartWeight).toBeGreaterThan(RECOMMENDATION_CONFIG.defaultViewWeight)
  })

  it('has cross-sell and upsell thresholds', () => {
    expect(RECOMMENDATION_CONFIG.defaultCrossSellConfidenceThreshold).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMax).toBeGreaterThan(RECOMMENDATION_CONFIG.defaultUpsellPriceDeltaMin)
  })

  it('has trending and new arrival window in days', () => {
    expect(RECOMMENDATION_CONFIG.trendingWindowDays).toBeGreaterThan(0)
    expect(RECOMMENDATION_CONFIG.newArrivalWindowDays).toBeGreaterThan(0)
  })

  it('has max audit entries safety limit', () => {
    expect(RECOMMENDATION_CONFIG.maxAuditEntries).toBeGreaterThan(0)
  })
})
