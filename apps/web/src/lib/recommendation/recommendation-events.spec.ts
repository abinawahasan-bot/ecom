import { describe, expect, it } from 'vitest'
import { createRecommendationStore } from './recommendation-store'
import { appendEvent, type RecommendationEventType } from './recommendation-events'

describe('appendEvent', () => {
  it('appends an event to the audit log', () => {
    const store = createRecommendationStore()
    appendEvent(store, 'catalog.product_created' as RecommendationEventType, { sku: 'A' })
    expect(store.auditLog).toHaveLength(1)
    expect(store.auditLog[0]?.type).toBe('catalog.product_created')
  })
  it('appends multiple events in order', () => {
    const store = createRecommendationStore()
    appendEvent(store, 'segment.created' as RecommendationEventType, { id: 's1' })
    appendEvent(store, 'segment.updated' as RecommendationEventType, { id: 's1' })
    expect(store.auditLog[0]?.type).toBe('segment.created')
    expect(store.auditLog[1]?.type).toBe('segment.updated')
  })
})
