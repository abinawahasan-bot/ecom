import type { LoyaltyTier, TierDefinition } from './loyalty-types'

export const TIER_DEFINITIONS: TierDefinition[] = [
  {
    id: 'bronze',
    name: 'Bronze',
    description: 'Welcome to MERIDIAN. Start earning points on every purchase.',
    threshold: 0,
    multiplier: 1.0,
    rank: 1,
    iconName: 'award',
    badgeClass: 'bg-amber-100 text-amber-900 border-amber-300',
    textClass: 'text-amber-700',
    ringClass: 'ring-amber-300',
    perks: [
      '1 point per $1 spent',
      'Member-only sale access',
      'Birthday surprise gift',
      'Wishlist early notifications',
    ],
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
  },
  {
    id: 'silver',
    name: 'Silver',
    description: 'Unlock enhanced benefits as you grow with MERIDIAN.',
    threshold: 500,
    multiplier: 1.25,
    rank: 2,
    iconName: 'medal',
    badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-400',
    textClass: 'text-zinc-600',
    ringClass: 'ring-zinc-400',
    perks: [
      '1.25x points on every order',
      'Free standard shipping over $75',
      '24-hour early sale access',
      '10% birthday discount',
      'Priority customer support',
    ],
    freeShipping: false,
    freeShippingThreshold: 75,
    birthdayDiscountPercent: 10,
    earlyAccessHours: 24,
    prioritySupport: true,
    concierge: false,
    exclusiveDrops: false,
    freeReturns: false,
    doublePointsEvents: false,
    pointsBonusPercent: 5,
  },
  {
    id: 'gold',
    name: 'Gold',
    description: 'Premium perks for our most engaged members.',
    threshold: 2000,
    multiplier: 1.5,
    rank: 3,
    iconName: 'trophy',
    badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-400',
    textClass: 'text-yellow-700',
    ringClass: 'ring-yellow-400',
    perks: [
      '1.5x points on every order',
      'Free standard shipping on all orders',
      '48-hour early sale access',
      '15% birthday discount',
      'Priority customer support',
      'Access to exclusive Gold member drops',
    ],
    freeShipping: true,
    freeShippingThreshold: 0,
    birthdayDiscountPercent: 15,
    earlyAccessHours: 48,
    prioritySupport: true,
    concierge: false,
    exclusiveDrops: true,
    freeReturns: false,
    doublePointsEvents: true,
    pointsBonusPercent: 10,
  },
  {
    id: 'platinum',
    name: 'Platinum',
    description: 'The pinnacle of MERIDIAN membership. White-glove treatment.',
    threshold: 5000,
    multiplier: 2.0,
    rank: 4,
    iconName: 'crown',
    badgeClass: 'bg-slate-100 text-slate-900 border-slate-500',
    textClass: 'text-slate-700',
    ringClass: 'ring-slate-500',
    perks: [
      '2x points on every order',
      'Free expedited shipping worldwide',
      '72-hour early sale access',
      '20% birthday discount',
      'Dedicated concierge service',
      'Exclusive Platinum-only collections',
      'Free returns on all orders',
      'Invitations to private events',
      'Double points events year-round',
    ],
    freeShipping: true,
    freeShippingThreshold: 0,
    birthdayDiscountPercent: 20,
    earlyAccessHours: 72,
    prioritySupport: true,
    concierge: true,
    exclusiveDrops: true,
    freeReturns: true,
    doublePointsEvents: true,
    pointsBonusPercent: 20,
  },
]

const TIER_BY_ID: Record<LoyaltyTier, TierDefinition> = TIER_DEFINITIONS.reduce(
  (acc, t) => {
    acc[t.id] = t
    return acc
  },
  {} as Record<LoyaltyTier, TierDefinition>,
)

export const LOYALTY_CONFIG = {
  tiers: TIER_DEFINITIONS,
  pointsPerDollar: 1,
  minRedemptionPoints: 100,
  pointsExpiryMonths: 12,
  signupBonusPoints: 100,
  birthdayBonusPoints: 200,
  reviewBonusPoints: 50,
  referralBonusPoints: 500,
  socialShareBonusPoints: 25,
  maxRedeemablePointsPercent: 50,
  enableTierDowngrade: true,
  tierDowngradeAfterMonths: 18,
  defaultCurrency: 'USD' as const,
  referralCodeLength: 8,
  redemptionCodeLength: 10,
  redemptionExpiryDays: 90,
}

export function getLoyaltyConfig(): typeof LOYALTY_CONFIG {
  return LOYALTY_CONFIG
}

export function getTierDefinition(tier: LoyaltyTier): TierDefinition {
  return TIER_BY_ID[tier]
}

export function getAllTierDefinitions(): TierDefinition[] {
  return TIER_DEFINITIONS
}

export function getTierByThreshold(lifetimePoints: number): TierDefinition {
  let current: TierDefinition = TIER_DEFINITIONS[0]!
  for (const tier of TIER_DEFINITIONS) {
    if (lifetimePoints >= tier.threshold) {
      current = tier
    }
  }
  return current
}

export function getNextTier(currentTier: LoyaltyTier): TierDefinition | null {
  const current = getTierDefinition(currentTier)
  const next = TIER_DEFINITIONS.find((t) => t.rank === current.rank + 1)
  return next ?? null
}
