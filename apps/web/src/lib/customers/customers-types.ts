export type CustomerStatus = 'active' | 'inactive' | 'blocked' | 'pending'
export type CustomerTier = 'standard' | 'silver' | 'gold' | 'platinum' | 'vip'
export type CustomerGender = 'male' | 'female' | 'other' | 'prefer_not_to_say'
export type CustomerActivityType = 'order_placed' | 'login' | 'profile_updated' | 'address_added' | 'wishlist_added' | 'review_submitted' | 'password_reset' | 'email_subscribed' | 'sms_subscribed' | 'support_contact'

export interface CustomerAddress {
  id: string
  label: string
  fullName: string
  line1: string
  line2?: string
  city: string
  postalCode: string
  country: string
  phone?: string
  isDefault: boolean
}

export interface CustomerActivity {
  id: string
  customerId: string
  type: CustomerActivityType
  description: string
  occurredAt: string
  metadata: Record<string, string | number | boolean | null>
}

export interface CustomerNote {
  id: string
  customerId: string
  authorId: string
  authorName: string
  body: string
  pinned: boolean
  createdAt: string
}

export interface Customer {
  id: string
  email: string
  firstName: string
  lastName: string
  phone?: string
  status: CustomerStatus
  tier: CustomerTier
  currency: string
  locale: string
  timezone: string
  company?: string
  vatNumber?: string
  taxExempt: boolean
  dateOfBirth?: string
  gender?: CustomerGender
  acceptsMarketing: boolean
  marketingChannels: Array<'email' | 'sms' | 'push'>
  addresses: CustomerAddress[]
  defaultAddressId?: string
  tags: string[]
  notes: CustomerNote[]
  activity: CustomerActivity[]
  totalOrders: number
  totalSpent: number
  avgOrderValue: number
  lastOrderAt?: string
  lastLoginAt?: string
  createdAt: string
  updatedAt: string
}

export interface CustomerStore {
  customers: Map<string, Customer>
  sequence: number
  auditLog: Array<{ id: string; action: string; payload: Record<string, string | number | boolean | undefined>; occurredAt: string }>
}

export interface CustomerStats {
  totalCustomers: number
  activeCount: number
  inactiveCount: number
  blockedCount: number
  pendingCount: number
  byTier: Record<string, number>
  byStatus: Record<string, number>
  totalRevenue: number
  avgLifetimeValue: number
  marketingOptInCount: number
}
