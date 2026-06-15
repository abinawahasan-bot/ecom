export type ProductEventType = 'created' | 'updated' | 'activated' | 'archived' | 'discontinued' | 'deleted' | 'inventory_adjusted' | 'variant_added' | 'image_added' | 'image_removed'

export interface ProductEvent<T = unknown> { type: ProductEventType; productId: string; payload: T; occurredAt: string }

export const PRODUCT_EVENTS = { CREATED: 'created' as const, UPDATED: 'updated' as const, ACTIVATED: 'activated' as const, ARCHIVED: 'archived' as const, DISCONTINUED: 'discontinued' as const, DELETED: 'deleted' as const, INVENTORY_ADJUSTED: 'inventory_adjusted' as const, VARIANT_ADDED: 'variant_added' as const, IMAGE_ADDED: 'image_added' as const, IMAGE_REMOVED: 'image_removed' as const }
