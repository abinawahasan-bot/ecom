import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import {
  attachSegmentToCustomer,
  bulkRecordInteractions,
  detachSegmentFromCustomer,
  getMostViewedSkus,
  getPreference,
  getPurchaseHistory,
  getRecentInteractions,
  getViewHistory,
  listAllCustomerPreferences,
  listCustomerHistory,
  recordInteraction,
  recordPurchaseStats,
  upsertPreference,
} from './customer-profile-service'

function makeInput(overrides: Record<string, unknown> = {}) {
  return {
    customerId: 'cust_1',
    sku: 'SKU-1',
    type: 'view' as const,
    context: 'homepage' as const,
    ...overrides,
  }
}

describe('recordInteraction', () => {
  it('records an interaction with default weight', () => {
    const store = createRecommendationStore()
    const i = recordInteraction(store, makeInput())
    expect(i.weight).toBeGreaterThan(0)
    expect(i.customerId).toBe('cust_1')
  })
  it('uses override weight when given', () => {
    const store = createRecommendationStore()
    const i = recordInteraction(store, makeInput({ weight: 9.5 }))
    expect(i.weight).toBe(9.5)
  })
  it('rejects empty customerId', () => {
    expect(() => recordInteraction(createRecommendationStore(), makeInput({ customerId: '' }))).toThrow()
  })
  it('rejects empty sku', () => {
    expect(() => recordInteraction(createRecommendationStore(), makeInput({ sku: '' }))).toThrow()
  })
})

describe('bulkRecordInteractions', () => {
  it('records multiple', () => {
    const store = createRecommendationStore()
    const list = bulkRecordInteractions(store, [makeInput(), makeInput({ sku: 'SKU-2' })])
    expect(list).toHaveLength(2)
  })
})

describe('listCustomerHistory and filters', () => {
  it('lists and filters history', () => {
    const store = createRecommendationStore()
    recordInteraction(store, makeInput({ type: 'view' }))
    recordInteraction(store, makeInput({ type: 'purchase' }))
    recordInteraction(store, makeInput({ type: 'view' }))
    expect(listCustomerHistory(store, 'cust_1')).toHaveLength(3)
    expect(getViewHistory(store, 'cust_1')).toHaveLength(2)
    expect(getPurchaseHistory(store, 'cust_1')).toHaveLength(1)
  })
  it('getRecentInteractions limits', () => {
    const store = createRecommendationStore()
    for (let i = 0; i < 5; i++) {
      recordInteraction(store, makeInput({ sku: `SKU-${i}` }))
    }
    expect(getRecentInteractions(store, 'cust_1', 3)).toHaveLength(3)
  })
  it('getMostViewedSkus orders by count', () => {
    const store = createRecommendationStore()
    recordInteraction(store, makeInput({ sku: 'A', type: 'view' }))
    recordInteraction(store, makeInput({ sku: 'A', type: 'view' }))
    recordInteraction(store, makeInput({ sku: 'B', type: 'view' }))
    const top = getMostViewedSkus(store, 'cust_1')
    expect(top[0]?.sku).toBe('A')
  })
})

describe('upsertPreference', () => {
  it('creates a new preference', () => {
    const store = createRecommendationStore()
    const p = upsertPreference(store, { customerId: 'cust_1', priceRangeMin: 10, priceRangeMax: 100 })
    expect(p.priceRangeMin).toBe(10)
    expect(p.priceRangeMax).toBe(100)
    expect(p.optedInPersonalization).toBe(true)
  })
  it('updates an existing preference', () => {
    const store = createRecommendationStore()
    upsertPreference(store, { customerId: 'cust_1', priceRangeMin: 10 })
    const updated = upsertPreference(store, { customerId: 'cust_1', priceRangeMin: 50 })
    expect(updated.priceRangeMin).toBe(50)
  })
  it('rejects empty customerId', () => {
    expect(() => upsertPreference(createRecommendationStore(), { customerId: '' })).toThrow()
  })
})

describe('recordPurchaseStats', () => {
  it('creates new preference if missing', () => {
    const store = createRecommendationStore()
    const p = recordPurchaseStats(store, 'cust_1', 99)
    expect(p.totalPurchases).toBe(1)
    expect(p.totalSpent).toBe(99)
  })
  it('increments existing preference', () => {
    const store = createRecommendationStore()
    recordPurchaseStats(store, 'cust_1', 99)
    const p = recordPurchaseStats(store, 'cust_1', 50)
    expect(p.totalPurchases).toBe(2)
    expect(p.totalSpent).toBe(149)
  })
})

describe('getPreference', () => {
  it('returns existing preference', () => {
    const store = createRecommendationStore()
    upsertPreference(store, { customerId: 'cust_1' })
    expect(getPreference(store, 'cust_1').customerId).toBe('cust_1')
  })
  it('throws on missing preference', () => {
    expect(() => getPreference(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('attachSegmentToCustomer and detachSegmentFromCustomer', () => {
  it('attaches segment id to preference', () => {
    const store = createRecommendationStore()
    const p = attachSegmentToCustomer(store, 'cust_1', 'seg_vip')
    expect(p.segmentIds).toContain('seg_vip')
  })
  it('does not double-attach', () => {
    const store = createRecommendationStore()
    attachSegmentToCustomer(store, 'cust_1', 'seg_vip')
    const p = attachSegmentToCustomer(store, 'cust_1', 'seg_vip')
    expect(p.segmentIds.filter((s) => s === 'seg_vip')).toHaveLength(1)
  })
  it('detaches', () => {
    const store = createRecommendationStore()
    attachSegmentToCustomer(store, 'cust_1', 'seg_vip')
    const p = detachSegmentFromCustomer(store, 'cust_1', 'seg_vip')
    expect(p.segmentIds).not.toContain('seg_vip')
  })
})

describe('listAllCustomerPreferences', () => {
  it('lists all preferences', () => {
    const store = createRecommendationStore()
    upsertPreference(store, { customerId: 'a' })
    upsertPreference(store, { customerId: 'b' })
    expect(listAllCustomerPreferences(store)).toHaveLength(2)
  })
})
