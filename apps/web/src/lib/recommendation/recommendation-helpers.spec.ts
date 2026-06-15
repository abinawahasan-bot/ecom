import { describe, expect, it } from 'vitest'
import {
  addMinutesIso,
  clamp,
  cosineSimilarity,
  daysBetween,
  defaultWeightForType,
  formatCategory,
  formatCrossSellRule,
  formatPercent,
  formatPlacement,
  formatPrice,
  formatPriceDelta,
  formatSegmentTier,
  formatStrategy,
  generateCode,
  generateId,
  isActiveProduct,
  isNewArrival,
  isValidCategory,
  isValidContext,
  isValidCrossSellRule,
  isValidCurrency,
  isValidPlacement,
  isValidStrategy,
  isValidUpsellRule,
  isWithinWindow,
  jaccardIndex,
  matchesBrand,
  matchesCategory,
  nowIso,
  priceWithinRange,
  segmentTierTone,
  strategyTone,
  summarizeInteractions,
  tierMeetsRequirement,
  upsellRuleTone,
  crossSellRuleTone,
} from './recommendation-helpers'
import type { CustomerInteraction, ProductCatalog, ProductCategory } from './recommendation-types'

describe('generateId and generateCode', () => {
  it('generateId produces a unique string with prefix', () => {
    const id1 = generateId('x')
    const id2 = generateId('x')
    expect(id1.startsWith('x_')).toBe(true)
    expect(id1).not.toBe(id2)
  })
  it('generateCode produces a code with prefix and dash', () => {
    const code = generateCode('X', 6)
    expect(code.startsWith('X-')).toBe(true)
    expect(code.length).toBe(8)
  })
})

describe('validators', () => {
  it('isValidCurrency accepts known currencies', () => {
    expect(isValidCurrency('USD')).toBe(true)
    expect(isValidCurrency('EUR')).toBe(true)
    expect(isValidCurrency('XYZ')).toBe(false)
  })
  it('isValidStrategy accepts known strategies', () => {
    expect(isValidStrategy('trending')).toBe(true)
    expect(isValidStrategy('hybrid')).toBe(true)
    expect(isValidStrategy('unknown')).toBe(false)
  })
  it('isValidContext accepts known contexts', () => {
    expect(isValidContext('homepage')).toBe(true)
    expect(isValidContext('abandoned_cart')).toBe(true)
    expect(isValidContext('unknown')).toBe(false)
  })
  it('isValidPlacement accepts known placements', () => {
    expect(isValidPlacement('homepage_hero')).toBe(true)
    expect(isValidPlacement('product_detail_cross_sell')).toBe(true)
    expect(isValidPlacement('unknown')).toBe(false)
  })
  it('isValidCategory accepts known categories', () => {
    expect(isValidCategory('apparel')).toBe(true)
    expect(isValidCategory('lifestyle')).toBe(true)
    expect(isValidCategory('unknown')).toBe(false)
  })
  it('isValidCrossSellRule accepts known rules', () => {
    expect(isValidCrossSellRule('frequently_bought_together')).toBe(true)
    expect(isValidCrossSellRule('unknown')).toBe(false)
  })
  it('isValidUpsellRule accepts known rules', () => {
    expect(isValidUpsellRule('price_tier_upgrade')).toBe(true)
    expect(isValidUpsellRule('unknown')).toBe(false)
  })
})

describe('defaultWeightForType', () => {
  it('returns positive weight for purchase and view', () => {
    expect(defaultWeightForType('purchase')).toBeGreaterThan(0)
    expect(defaultWeightForType('view')).toBeGreaterThan(0)
  })
  it('returns negative weight for refund and remove_from_cart', () => {
    expect(defaultWeightForType('refund')).toBeLessThan(0)
    expect(defaultWeightForType('remove_from_cart')).toBeLessThan(0)
  })
})

describe('formatters', () => {
  it('formatPrice renders with currency', () => {
    expect(formatPrice(12.5, 'USD')).toBe('USD 12.50')
  })
  it('formatPriceDelta adds a sign', () => {
    expect(formatPriceDelta(5, 'USD')).toBe('+USD 5.00')
    expect(formatPriceDelta(-5, 'EUR')).toBe('-EUR 5.00')
  })
  it('formatPercent multiplies by 100 and adds %', () => {
    expect(formatPercent(0.5)).toBe('50.0%')
  })
  it('formatStrategy, formatPlacement, formatCategory return human labels', () => {
    expect(formatStrategy('frequently_bought_together')).toBe('Frequently bought together')
    expect(formatPlacement('homepage_hero')).toBe('Homepage hero')
    expect(formatCategory('lifestyle')).toBe('Lifestyle')
  })
  it('formatCrossSellRule and formatSegmentTier return labels', () => {
    expect(formatCrossSellRule('bundle_suggestion')).toBe('Bundle suggestion')
    expect(formatSegmentTier('platinum')).toBe('Platinum')
  })
})

describe('tone resolvers', () => {
  it('strategyTone returns a valid tone', () => {
    const tones = ['success', 'info', 'warning', 'danger', 'neutral'] as const
    expect(tones).toContain(strategyTone('trending'))
    expect(tones).toContain(strategyTone('best_selling'))
  })
  it('crossSellRuleTone returns a valid tone', () => {
    const tones = ['success', 'info', 'warning', 'danger', 'neutral'] as const
    expect(tones).toContain(crossSellRuleTone('frequently_bought_together'))
  })
  it('upsellRuleTone returns a valid tone', () => {
    const tones = ['success', 'info', 'warning', 'danger', 'neutral'] as const
    expect(tones).toContain(upsellRuleTone('price_tier_upgrade'))
  })
  it('segmentTierTone returns a valid tone', () => {
    const tones = ['neutral', 'info', 'warning', 'success'] as const
    expect(tones).toContain(segmentTierTone('gold'))
  })
})

describe('date utilities', () => {
  it('nowIso returns ISO 8601 string', () => {
    expect(new Date(nowIso()).toString()).not.toBe('Invalid Date')
  })
  it('addMinutesIso shifts by N minutes', () => {
    const base = '2025-01-01T10:00:00Z'
    expect(addMinutesIso(base, 30)).toBe('2025-01-01T10:30:00.000Z')
    expect(addMinutesIso(base, -15)).toBe('2025-01-01T09:45:00.000Z')
  })
  it('daysBetween returns integer days', () => {
    expect(daysBetween('2025-01-01T00:00:00Z', '2025-01-04T00:00:00Z')).toBe(3)
  })
  it('isWithinWindow detects recency', () => {
    expect(isWithinWindow('2025-01-01T00:00:00Z', 30, '2025-01-15T00:00:00Z')).toBe(true)
    expect(isWithinWindow('2024-01-01T00:00:00Z', 30, '2025-01-15T00:00:00Z')).toBe(false)
  })
})

describe('product utilities', () => {
  const product = (overrides: Partial<ProductCatalog>): ProductCatalog => ({
    id: 'p1', sku: 'SKU-1', productId: 'PROD-1', name: 'Test Tee', description: 'd',
    category: 'tees' as ProductCategory, brand: 'MERIDIAN', basePrice: 50, baseCurrency: 'USD',
    attributes: [], tags: [], collections: [], relatedSkus: [],
    active: true, launchedAt: '2025-01-01T00:00:00Z', createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z',
    ...overrides,
  })

  it('matchesCategory matches exact category', () => {
    expect(matchesCategory(product({ category: 'tees' }), 'tees')).toBe(true)
    expect(matchesCategory(product({ category: 'tees' }), 'shirts')).toBe(false)
  })
  it('matchesBrand matches exact brand', () => {
    expect(matchesBrand(product({ brand: 'MERIDIAN' }), 'MERIDIAN')).toBe(true)
    expect(matchesBrand(product({ brand: 'OTHER' }), 'MERIDIAN')).toBe(false)
  })
  it('isActiveProduct checks active flag and launch date', () => {
    expect(isActiveProduct(product({ active: true }), '2025-01-02T00:00:00Z')).toBe(true)
    expect(isActiveProduct(product({ active: false }), '2025-01-02T00:00:00Z')).toBe(false)
    expect(isActiveProduct(product({ launchedAt: '2030-01-01T00:00:00Z' }), '2025-01-02T00:00:00Z')).toBe(false)
  })
  it('isNewArrival checks launch date within window', () => {
    expect(isNewArrival(product({ launchedAt: '2025-01-01T00:00:00Z' }), '2025-01-15T00:00:00Z', 30)).toBe(true)
    expect(isNewArrival(product({ launchedAt: '2024-01-01T00:00:00Z' }), '2025-01-15T00:00:00Z', 30)).toBe(false)
  })
})

describe('summarizeInteractions', () => {
  it('counts interactions by type and weight', () => {
    const interactions: CustomerInteraction[] = [
      { id: '1', customerId: 'c1', sku: 'A', type: 'view', weight: 1, context: 'homepage', occurredAt: '2025-01-01T00:00:00Z' },
      { id: '2', customerId: 'c1', sku: 'A', type: 'purchase', weight: 5, context: 'homepage', occurredAt: '2025-01-02T00:00:00Z' },
      { id: '3', customerId: 'c1', sku: 'B', type: 'add_to_cart', weight: 2, context: 'cart', occurredAt: '2025-01-03T00:00:00Z' },
      { id: '4', customerId: 'c1', sku: 'B', type: 'review', weight: 1.5, context: 'homepage', occurredAt: '2025-01-04T00:00:00Z' },
    ]
    const result = summarizeInteractions(interactions)
    expect(result.views).toBe(1)
    expect(result.purchases).toBe(1)
    expect(result.addToCarts).toBe(1)
    expect(result.reviews).toBe(1)
    expect(result.totalWeight).toBe(9.5)
    expect(result.uniqueSkus).toBe(2)
  })
})

describe('priceWithinRange', () => {
  it('returns true for prices within range', () => {
    expect(priceWithinRange(50, 10, 100)).toBe(true)
  })
  it('returns false for prices outside range', () => {
    expect(priceWithinRange(5, 10, 100)).toBe(false)
    expect(priceWithinRange(200, 10, 100)).toBe(false)
  })
  it('boundary inclusive', () => {
    expect(priceWithinRange(10, 10, 100)).toBe(true)
    expect(priceWithinRange(100, 10, 100)).toBe(true)
  })
})

describe('tierMeetsRequirement', () => {
  it('higher tiers meet lower tier requirements', () => {
    expect(tierMeetsRequirement('platinum', 'bronze')).toBe(true)
    expect(tierMeetsRequirement('gold', 'silver')).toBe(true)
  })
  it('lower tiers do not meet higher requirements', () => {
    expect(tierMeetsRequirement('bronze', 'gold')).toBe(false)
    expect(tierMeetsRequirement('silver', 'platinum')).toBe(false)
  })
})

describe('similarity functions', () => {
  it('cosineSimilarity returns 0 for orthogonal', () => {
    expect(cosineSimilarity([1, 0], [0, 1])).toBe(0)
  })
  it('cosineSimilarity returns 1 for identical', () => {
    expect(cosineSimilarity([1, 2, 3], [1, 2, 3])).toBeCloseTo(1)
  })
  it('cosineSimilarity returns 0 for different lengths', () => {
    expect(cosineSimilarity([1, 2], [1, 2, 3])).toBe(0)
  })
  it('cosineSimilarity returns 0 for zero vector', () => {
    expect(cosineSimilarity([0, 0], [0, 0])).toBe(0)
  })
  it('jaccardIndex returns 0 for two empty arrays', () => {
    expect(jaccardIndex([], [])).toBe(0)
  })
  it('jaccardIndex returns 1 for identical', () => {
    expect(jaccardIndex(['a', 'b'], ['a', 'b'])).toBe(1)
  })
  it('jaccardIndex returns 1/3 for one of three overlap', () => {
    expect(jaccardIndex(['a', 'b'], ['b', 'c'])).toBeCloseTo(0.333, 2)
  })
  it('jaccardIndex returns 0.5 for two of three overlap', () => {
    expect(jaccardIndex(['a', 'b', 'c'], ['b', 'c', 'd'])).toBeCloseTo(0.5, 2)
  })
})

describe('clamp', () => {
  it('clamps below min', () => {
    expect(clamp(-1, 0, 10)).toBe(0)
  })
  it('clamps above max', () => {
    expect(clamp(20, 0, 10)).toBe(10)
  })
  it('passes through mid range', () => {
    expect(clamp(5, 0, 10)).toBe(5)
  })
})
