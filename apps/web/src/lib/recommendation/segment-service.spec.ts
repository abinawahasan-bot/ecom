import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { upsertPreference } from './customer-profile-service'
import {
  createSegment,
  deactivateSegment,
  deleteSegment,
  evaluateCustomerSegments,
  getSegment,
  listActiveSegments,
  listAllSegments,
  matchCustomerToSegment,
  refreshAllSegmentMemberCounts,
  refreshSegmentMemberCount,
  updateSegment,
} from './segment-service'
import type { CreateSegmentInput, SegmentCriterion } from './recommendation-types'

function makeInput(overrides: Partial<CreateSegmentInput> = {}): CreateSegmentInput {
  const criteria: SegmentCriterion[] = [{ type: 'lifetime_spend_min', value: 1000 }]
  return {
    code: 'SEG-VIP',
    name: 'VIP customers',
    description: 'High spenders',
    criteria,
    ...overrides,
  }
}

describe('createSegment', () => {
  it('creates a new segment', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    expect(s.code).toBe('SEG-VIP')
    expect(s.active).toBe(true)
  })
  it('rejects empty code', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ code: '' }))).toThrow()
  })
  it('rejects empty name', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ name: '' }))).toThrow()
  })
  it('rejects empty criteria', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ criteria: [] }))).toThrow()
  })
  it('rejects duplicate code', () => {
    const store = createRecommendationStore()
    createSegment(store, makeInput())
    expect(() => createSegment(store, makeInput())).toThrow()
  })
  it('rejects negative spend min', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ criteria: [{ type: 'lifetime_spend_min', value: -1 }] }))).toThrow()
  })
  it('rejects invalid spend range', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ criteria: [{ type: 'lifetime_spend_range', min: 100, max: 10 }] }))).toThrow()
  })
  it('rejects negative purchase count', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ criteria: [{ type: 'purchase_count_min', value: -1 }] }))).toThrow()
  })
  it('rejects negative last-purchase days', () => {
    expect(() => createSegment(createRecommendationStore(), makeInput({ criteria: [{ type: 'last_purchase_within_days', value: -1 }] }))).toThrow()
  })
})

describe('updateSegment', () => {
  it('updates name', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    const updated = updateSegment(store, s.id, { name: 'Updated' })
    expect(updated.name).toBe('Updated')
  })
  it('updates criteria', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    const updated = updateSegment(store, s.id, { criteria: [{ type: 'purchase_count_min', value: 5 }] })
    expect(updated.criteria).toHaveLength(1)
  })
  it('rejects empty criteria', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    expect(() => updateSegment(store, s.id, { criteria: [] })).toThrow()
  })
  it('rejects unknown id', () => {
    expect(() => updateSegment(createRecommendationStore(), 'X', { name: 'X' })).toThrow()
  })
})

describe('deactivateSegment and deleteSegment', () => {
  it('deactivates', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    const d = deactivateSegment(store, s.id)
    expect(d.active).toBe(false)
  })
  it('deletes', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    deleteSegment(store, s.id)
    expect(store.segments.size).toBe(0)
  })
  it('rejects delete with members', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    s.memberCount = 5
    store.segments.set(s.id, s)
    expect(() => deleteSegment(store, s.id)).toThrow()
  })
  it('rejects unknown id', () => {
    expect(() => deactivateSegment(createRecommendationStore(), 'X')).toThrow()
    expect(() => deleteSegment(createRecommendationStore(), 'X')).toThrow()
  })
})

describe('getSegment, listActiveSegments, listAllSegments', () => {
  it('returns and lists', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    expect(getSegment(store, s.id).code).toBe('SEG-VIP')
    expect(listActiveSegments(store)).toHaveLength(1)
    deactivateSegment(store, s.id)
    expect(listActiveSegments(store)).toHaveLength(0)
    expect(listAllSegments(store)).toHaveLength(1)
  })
})

describe('refreshSegmentMemberCount and refreshAllSegmentMemberCounts', () => {
  it('counts customers matching criteria', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    upsertPreference(store, { customerId: 'big' })
    store.preferences.set('big', { ...store.preferences.get('big')!, totalSpent: 2000 })
    upsertPreference(store, { customerId: 'small' })
    store.preferences.set('small', { ...store.preferences.get('small')!, totalSpent: 100 })
    refreshSegmentMemberCount(store, s.id)
    expect(store.segments.get(s.id)?.memberCount).toBe(1)
  })
  it('refreshAll', () => {
    const store = createRecommendationStore()
    createSegment(store, makeInput())
    expect(refreshAllSegmentMemberCounts(store)).toHaveLength(1)
  })
})

describe('evaluateCustomerSegments and matchCustomerToSegment', () => {
  it('matches customer with spend >= min', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    upsertPreference(store, { customerId: 'cust' })
    store.preferences.set('cust', { ...store.preferences.get('cust')!, totalSpent: 2000 })
    const matched = evaluateCustomerSegments(store, 'cust')
    expect(matched.find((m) => m.id === s.id)).toBeDefined()
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('returns empty for unknown customer', () => {
    expect(evaluateCustomerSegments(createRecommendationStore(), 'X')).toEqual([])
  })
  it('returns false for unknown customer on matchCustomerToSegment', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput())
    expect(matchCustomerToSegment(store, 'X', s.id)).toBe(false)
  })
  it('matches purchase_count_min', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-LOYAL', criteria: [{ type: 'purchase_count_min', value: 3 }] }))
    upsertPreference(store, { customerId: 'cust' })
    store.preferences.set('cust', { ...store.preferences.get('cust')!, totalPurchases: 5 })
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('matches last_purchase_within_days', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-ACTIVE', criteria: [{ type: 'last_purchase_within_days', value: 30 }] }))
    upsertPreference(store, { customerId: 'cust' })
    const updated = { ...store.preferences.get('cust')!, lastActiveAt: new Date().toISOString() }
    store.preferences.set('cust', updated)
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('matches category_affinity', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-TEES', criteria: [{ type: 'category_affinity', category: 'tees' }] }))
    upsertPreference(store, { customerId: 'cust', favoriteCategories: ['tees'] })
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('matches brand_affinity', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-MERIDIAN', criteria: [{ type: 'brand_affinity', brand: 'MERIDIAN' }] }))
    upsertPreference(store, { customerId: 'cust', preferredBrands: ['MERIDIAN'] })
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('matches attribute_preference', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-ECO', criteria: [{ type: 'attribute_preference', attribute: 'eco_friendly' }] }))
    upsertPreference(store, { customerId: 'cust', preferredAttributes: ['eco_friendly'] })
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
  it('matches loyalty_tier (always)', () => {
    const store = createRecommendationStore()
    const s = createSegment(store, makeInput({ code: 'SEG-PLAT', criteria: [{ type: 'loyalty_tier', value: 'platinum' }] }))
    upsertPreference(store, { customerId: 'cust' })
    expect(matchCustomerToSegment(store, 'cust', s.id)).toBe(true)
  })
})
