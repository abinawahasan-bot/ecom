import type { CustomerActivityType, CustomerStatus, CustomerTier } from './customers-types'

export const CUSTOMERS_CONFIG = {
  statuses: ['active', 'inactive', 'blocked', 'pending'] as CustomerStatus[],
  tiers: ['standard', 'silver', 'gold', 'platinum', 'vip'] as CustomerTier[],
  activityTypes: ['order_placed', 'login', 'profile_updated', 'address_added', 'wishlist_added', 'review_submitted', 'password_reset', 'email_subscribed', 'sms_subscribed', 'support_contact'] as CustomerActivityType[],
  maxFirstNameLength: 64,
  maxLastNameLength: 64,
  maxEmailLength: 254,
  maxPhoneLength: 32,
  maxAddressCount: 20,
  maxTagCount: 20,
  maxNoteCount: 100,
  maxActivityCount: 500,
  maxNoteLength: 2000,
  allowedStatusTransitions: {
    active: ['inactive', 'blocked'],
    inactive: ['active'],
    blocked: ['active'],
    pending: ['active', 'blocked'],
  } as Record<CustomerStatus, CustomerStatus[]>,
  isValidStatus: (s: string): s is CustomerStatus => (['active', 'inactive', 'blocked', 'pending'] as string[]).includes(s),
  isValidTier: (t: string): t is CustomerTier => (['standard', 'silver', 'gold', 'platinum', 'vip'] as string[]).includes(t),
  isValidActivityType: (a: string): a is CustomerActivityType => (['order_placed', 'login', 'profile_updated', 'address_added', 'wishlist_added', 'review_submitted', 'password_reset', 'email_subscribed', 'sms_subscribed', 'support_contact'] as string[]).includes(a),
}
