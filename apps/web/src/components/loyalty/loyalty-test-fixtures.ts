import type {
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

const NOW = '2025-01-15T00:00:00Z'

const DEFAULT_TIER: TierDefinition = {
  id: 'bronze',
  name: 'Bronze',
  description: 'Welcome to MERIDIAN.',
  threshold: 0,
  multiplier: 1.0,
  rank: 1,
  iconName: 'award',
  badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
  textClass: 'text-amber-700',
  ringClass: 'ring-amber-300',
  perks: ['1 point per $1 spent'],
  freeShipping: false,
  freeShippingThreshold: null,
  birthdayDiscountPercent: 10,
  earlyAccessHours: 0,
  prioritySupport: false,
  concierge: false,
  exclusiveDrops: false,
  freeReturns: false,
  doublePointsEvents: false,
  pointsBonusPercent: 0,
}

export function buildTier(overrides: Partial<TierDefinition> = {}): TierDefinition {
  return {
    ...DEFAULT_TIER,
    ...overrides,
  }
}

export function buildAccount(overrides: Partial<LoyaltyAccount> = {}): LoyaltyAccount {
  return {
    id: 'acc-1',
    customerId: 'cust-1',
    customerEmail: 'jane.doe@meridian.shop',
    customerName: 'Jane Doe',
    tier: 'bronze',
    pointsBalance: 500,
    lifetimePoints: 500,
    pointsRedeemed: 0,
    pointsExpired: 0,
    lifetimeSpend: 50000,
    currency: 'USD',
    joinedAt: NOW,
    lastActivityAt: NOW,
    active: true,
    optedInMarketing: true,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildTransaction(
  overrides: Partial<PointsTransaction> = {},
): PointsTransaction {
  return {
    id: 'pxt-1',
    accountId: 'acc-1',
    customerId: 'cust-1',
    type: 'earn' as LoyaltyTransactionType,
    amount: 100,
    balanceAfter: 600,
    source: 'order' as LoyaltySource,
    description: 'Earned 100 points',
    createdAt: NOW,
    ...overrides,
  }
}

export function buildReward(overrides: Partial<Reward> = {}): Reward {
  return {
    id: 'rwd-1',
    code: 'REWARD-TEST',
    slug: 'test-reward',
    name: 'Test Reward',
    description: 'A test reward.',
    type: 'discount_percentage' as RewardType,
    cost: 100,
    value: 1000,
    currency: 'USD',
    stock: 10,
    redeemedCount: 0,
    active: true,
    highlight: false,
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildRedemption(
  overrides: Partial<RewardRedemption> = {},
): RewardRedemption {
  return {
    id: 'rdm-1',
    code: 'ABCDE-FGHIJ',
    accountId: 'acc-1',
    customerId: 'cust-1',
    customerEmail: 'jane.doe@meridian.shop',
    rewardId: 'rwd-1',
    rewardCode: 'REWARD-TEST',
    rewardName: 'Test Reward',
    rewardType: 'discount_percentage' as RewardType,
    pointsCost: 100,
    status: 'pending' as RedemptionStatus,
    expiresAt: '2025-04-15T00:00:00Z',
    createdAt: NOW,
    updatedAt: NOW,
    ...overrides,
  }
}

export function buildTierList(): TierDefinition[] {
  return [
    { ...DEFAULT_TIER },
    { ...DEFAULT_TIER, id: 'silver', name: 'Silver', threshold: 500, multiplier: 1.25, rank: 2, iconName: 'medal', badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-400', textClass: 'text-zinc-600', ringClass: 'ring-zinc-400', perks: ['1.25x points'], pointsBonusPercent: 5 },
    { ...DEFAULT_TIER, id: 'gold', name: 'Gold', threshold: 2000, multiplier: 1.5, rank: 3, iconName: 'trophy', badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-400', textClass: 'text-yellow-700', ringClass: 'ring-yellow-400', perks: ['1.5x points'], pointsBonusPercent: 10, freeShipping: true },
    { ...DEFAULT_TIER, id: 'platinum', name: 'Platinum', threshold: 5000, multiplier: 2.0, rank: 4, iconName: 'crown', badgeClass: 'bg-slate-100 text-slate-900 border-slate-500', textClass: 'text-slate-700', ringClass: 'ring-slate-500', perks: ['2x points'], pointsBonusPercent: 20, freeShipping: true, concierge: true },
  ]
}

export function ensureTier(tier: LoyaltyTier): TierDefinition {
  return buildTier({ id: tier, rank: { bronze: 1, silver: 2, gold: 3, platinum: 4 }[tier], name: tier.charAt(0).toUpperCase() + tier.slice(1) })
}
