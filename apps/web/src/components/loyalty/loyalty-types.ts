import type {
  Currency,
  LoyaltyAccount,
  LoyaltySource,
  LoyaltyTier,
  LoyaltyTransactionType,
  PointsTransaction,
  RedemptionStatus,
  Reward,
  RewardRedemption,
  RewardType,
  TierDefinition,
} from '@/lib/loyalty/loyalty-types'

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export interface TierView {
  id: LoyaltyTier
  name: string
  description: string
  threshold: number
  multiplier: number
  rank: number
  iconName: TierDefinition['iconName']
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
  tone: Tone
}

export interface LoyaltyAccountView {
  id: string
  customerId: string
  customerEmail: string
  customerName?: string
  tier: LoyaltyTier
  tierName: string
  tierView: TierView
  pointsBalance: number
  pointsBalanceLabel: string
  lifetimePoints: number
  lifetimePointsLabel: string
  pointsRedeemed: number
  pointsRedeemedLabel: string
  pointsExpired: number
  pointsExpiredLabel: string
  lifetimeSpend: number
  currency: Currency
  currencyLabel: string
  lifetimeSpendLabel: string
  joinedAt: string
  lastActivityAt: string
  lastTierUpgradeAt?: string
  birthday?: string
  referredBy?: string
  referralCode?: string
  notes?: string
  active: boolean
  optedInMarketing: boolean
  progressPercent: number
  pointsToNextTier: number
  nextTier: TierView | null
  isHighestTier: boolean
  createdAt: string
  updatedAt: string
}

export interface PointsTransactionView {
  id: string
  accountId: string
  customerId: string
  type: LoyaltyTransactionType
  typeLabel: string
  typeTone: Tone
  typeSign: 1 | -1
  amount: number
  amountLabel: string
  balanceAfter: number
  balanceAfterLabel: string
  source: LoyaltySource
  sourceLabel: string
  sourceId?: string
  description: string
  expiresAt?: string
  redeemedRewardId?: string
  issuedBy?: string
  createdAt: string
}

export interface RewardView {
  id: string
  code: string
  slug: string
  name: string
  description: string
  type: RewardType
  typeLabel: string
  cost: number
  costLabel: string
  value: number
  valueLabel: string
  currency?: Currency
  minTier?: LoyaltyTier
  minTierName?: string
  minOrderTotal?: number
  stock: number | null
  stockLabel: string
  redeemedCount: number
  imageUrl?: string
  badge?: string
  terms?: string
  active: boolean
  available: boolean
  isLocked: boolean
  affordabilityLabel: string
  validFrom?: string
  validUntil?: string
  perCustomerLimit?: number
  highlight: boolean
  createdAt: string
  updatedAt: string
}

export interface RewardRedemptionView {
  id: string
  code: string
  accountId: string
  customerId: string
  customerEmail: string
  rewardId: string
  rewardCode: string
  rewardName: string
  rewardType: RewardType
  rewardTypeLabel: string
  pointsCost: number
  pointsCostLabel: string
  status: RedemptionStatus
  statusLabel: string
  statusTone: Tone
  isTerminal: boolean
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

export type LoyaltyTab = 'account' | 'rewards' | 'history' | 'redemptions' | 'tiers'

export interface LoyaltyTabConfig {
  id: LoyaltyTab
  label: string
  count: number
}

export interface LoyaltyState {
  customerId: string
  account: LoyaltyAccountView | null
  transactions: PointsTransactionView[]
  rewards: RewardView[]
  redemptions: RewardRedemptionView[]
  activeTab: LoyaltyTab
  selectedRewardId: string | null
  selectedRedemptionId: string | null
  isLoading: boolean
  error: string | null
}

export type LoyaltyAction =
  | { type: 'SET_ACCOUNT'; account: LoyaltyAccount | null }
  | { type: 'SET_TRANSACTIONS'; transactions: PointsTransaction[] }
  | { type: 'SET_REWARDS'; rewards: Reward[] }
  | { type: 'SET_REDEMPTIONS'; redemptions: RewardRedemption[] }
  | { type: 'SET_ACTIVE_TAB'; tab: LoyaltyTab }
  | { type: 'SET_SELECTED_REWARD'; id: string | null }
  | { type: 'SET_SELECTED_REDEMPTION'; id: string | null }
  | { type: 'SET_LOADING'; loading: boolean }
  | { type: 'SET_ERROR'; error: string | null }
  | { type: 'RESET'; customerId: string }
