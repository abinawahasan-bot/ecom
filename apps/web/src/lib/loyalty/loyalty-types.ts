export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD'

export type LoyaltyTier = 'bronze' | 'silver' | 'gold' | 'platinum'

export type LoyaltyTransactionType = 'earn' | 'redeem' | 'adjust' | 'expire' | 'refund' | 'bonus'

export type LoyaltySource =
  | 'order'
  | 'review'
  | 'signup'
  | 'birthday'
  | 'referral'
  | 'social_share'
  | 'admin_adjustment'
  | 'redemption'
  | 'expiry'
  | 'tier_bonus'
  | 'refund'
  | 'campaign'
  | 'survey'
  | 'support_adjustment'

export type RewardType =
  | 'discount_percentage'
  | 'discount_fixed'
  | 'free_shipping'
  | 'free_product'
  | 'gift_card'
  | 'early_access'
  | 'experience'
  | 'donation'
  | 'shipping_upgrade'
  | 'wrapping'

export type RedemptionStatus = 'pending' | 'fulfilled' | 'expired' | 'cancelled'

export interface TierDefinition {
  id: LoyaltyTier
  name: string
  description: string
  threshold: number
  multiplier: number
  rank: number
  iconName: 'award' | 'medal' | 'trophy' | 'crown'
  badgeClass: string
  textClass: string
  ringClass: string
  perks: string[]
  freeShipping: boolean
  freeShippingThreshold: number | null
  birthdayDiscountPercent: number
  earlyAccessHours: number
  prioritySupport: boolean
  concierge: boolean
  exclusiveDrops: boolean
  freeReturns: boolean
  doublePointsEvents: boolean
  pointsBonusPercent: number
}

export interface LoyaltyAccount {
  id: string
  customerId: string
  customerEmail: string
  customerName?: string
  tier: LoyaltyTier
  pointsBalance: number
  lifetimePoints: number
  pointsRedeemed: number
  pointsExpired: number
  lifetimeSpend: number
  currency: Currency
  joinedAt: string
  lastActivityAt: string
  lastTierUpgradeAt?: string
  birthday?: string
  referredBy?: string
  referralCode?: string
  notes?: string
  active: boolean
  optedInMarketing: boolean
  createdAt: string
  updatedAt: string
}

export interface PointsTransaction {
  id: string
  accountId: string
  customerId: string
  type: LoyaltyTransactionType
  amount: number
  balanceAfter: number
  source: LoyaltySource
  sourceId?: string
  description: string
  expiresAt?: string
  redeemedRewardId?: string
  issuedBy?: string
  metadata?: Record<string, string | number | boolean | undefined>
  createdAt: string
}

export interface Reward {
  id: string
  code: string
  slug: string
  name: string
  description: string
  type: RewardType
  cost: number
  value: number
  currency?: Currency
  minTier?: LoyaltyTier
  minOrderTotal?: number
  stock: number | null
  redeemedCount: number
  imageUrl?: string
  badge?: string
  terms?: string
  active: boolean
  validFrom?: string
  validUntil?: string
  perCustomerLimit?: number
  highlight: boolean
  metadata?: Record<string, string | number | boolean | undefined>
  createdAt: string
  updatedAt: string
}

export interface RewardRedemption {
  id: string
  code: string
  accountId: string
  customerId: string
  customerEmail: string
  rewardId: string
  rewardCode: string
  rewardName: string
  rewardType: RewardType
  pointsCost: number
  status: RedemptionStatus
  discountAmount?: number
  currency?: Currency
  expiresAt: string
  fulfilledAt?: string
  cancelledAt?: string
  appliedToOrderId?: string
  notes?: string
  createdAt: string
  updatedAt: string
}

export interface CreateLoyaltyAccountInput {
  customerId: string
  customerEmail: string
  customerName?: string
  birthday?: string
  referredBy?: string
  optedInMarketing?: boolean
}

export interface UpdateLoyaltyAccountInput {
  customerName?: string
  birthday?: string
  notes?: string
  active?: boolean
  optedInMarketing?: boolean
}

export interface CreatePointsTransactionInput {
  accountId: string
  customerId: string
  type: LoyaltyTransactionType
  amount: number
  source: LoyaltySource
  sourceId?: string
  description: string
  expiresAt?: string
  redeemedRewardId?: string
  issuedBy?: string
  metadata?: Record<string, string | number | boolean | undefined>
}

export interface CreateRewardInput {
  code: string
  slug: string
  name: string
  description: string
  type: RewardType
  cost: number
  value: number
  currency?: Currency
  minTier?: LoyaltyTier
  minOrderTotal?: number
  stock?: number | null
  imageUrl?: string
  badge?: string
  terms?: string
  validFrom?: string
  validUntil?: string
  perCustomerLimit?: number
  highlight?: boolean
}

export interface UpdateRewardInput {
  name?: string
  description?: string
  cost?: number
  value?: number
  minTier?: LoyaltyTier
  minOrderTotal?: number
  stock?: number | null
  imageUrl?: string
  badge?: string
  terms?: string
  active?: boolean
  validFrom?: string
  validUntil?: string
  perCustomerLimit?: number
  highlight?: boolean
}

export interface RedeemRewardInput {
  accountId: string
  customerId: string
  customerEmail: string
  rewardId: string
  notes?: string
}

export interface TransitionRedemptionInput {
  status: RedemptionStatus
  appliedToOrderId?: string
  discountAmount?: number
  notes?: string
  reason?: string
}

export interface LoyaltyResult<T> {
  ok: boolean
  data?: T
  error?: { code: string; message: string; param?: string }
}

export interface LoyaltyStore {
  accounts: Map<string, LoyaltyAccount>
  transactions: Map<string, PointsTransaction>
  rewards: Map<string, Reward>
  redemptions: Map<string, RewardRedemption>
  transactionSequence: number
  redemptionSequence: number
  rewardSequence: number
  events: Array<{ id: string; type: string; payload: unknown; occurredAt: string }>
}
