export type CustomerEventType = 'created' | 'updated' | 'activated' | 'deactivated' | 'blocked' | 'tier_changed' | 'address_added' | 'address_removed' | 'note_added' | 'activity_recorded' | 'deleted'

export interface CustomerEvent<T = unknown> { type: CustomerEventType; customerId: string; payload: T; occurredAt: string }

export const CUSTOMER_EVENTS = { CREATED: 'created' as const, UPDATED: 'updated' as const, ACTIVATED: 'activated' as const, DEACTIVATED: 'deactivated' as const, BLOCKED: 'blocked' as const, TIER_CHANGED: 'tier_changed' as const, ADDRESS_ADDED: 'address_added' as const, ADDRESS_REMOVED: 'address_removed' as const, NOTE_ADDED: 'note_added' as const, ACTIVITY_RECORDED: 'activity_recorded' as const, DELETED: 'deleted' as const }
