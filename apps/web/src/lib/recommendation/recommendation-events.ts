import { appendRecommendationEvent } from './recommendation-store'
import type { RecommendationStore } from './recommendation-types'

export type RecommendationEventType =
  | 'catalog.product_created'
  | 'catalog.product_updated'
  | 'catalog.product_discontinued'
  | 'interaction.recorded'
  | 'preference.upserted'
  | 'segment.created'
  | 'segment.updated'
  | 'segment.deactivated'
  | 'recommendation.generated'
  | 'recommendation.expired'
  | 'recommendation_item.shown'
  | 'recommendation_item.clicked'
  | 'recommendation_item.added'
  | 'recommendation_item.purchased'
  | 'recommendation_item.dismissed'
  | 'cross_sell.created'
  | 'cross_sell.updated'
  | 'cross_sell.deactivated'
  | 'upsell.created'
  | 'upsell.updated'
  | 'upsell.deactivated'
  | 'homepage_slot.created'
  | 'homepage_slot.updated'
  | 'homepage_slot.deactivated'
  | 'homepage.layout_generated'

export function appendEvent(store: RecommendationStore, type: RecommendationEventType, payload: unknown): void {
  appendRecommendationEvent(store, type, payload)
}
