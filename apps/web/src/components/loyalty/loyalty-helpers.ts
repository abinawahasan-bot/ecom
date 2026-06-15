import {
  addDays,
  addMonths,
  daysBetween,
  formatCurrencyAmount,
  formatDate,
  formatDateTime,
  formatPoints,
  generateId,
  generateRedemptionCode,
  generateReferralCode,
  isExpired,
  isRedemptionTerminal,
  isValidCurrency,
  isValidEmail,
  pointsFromSpend,
  redemptionStatusLabel,
  redemptionStatusTone,
  rewardTypeLabel,
  sourceLabel,
  tierMeetsRequirement,
  tierName,
  tierRank,
  transactionTypeLabel,
  transactionTypeSign,
  transactionTypeTone,
} from '@/lib/loyalty/loyalty-helpers'
import {
  getNextTier,
  getTierByThreshold,
  getTierDefinition,
} from '@/lib/loyalty/loyalty-config'
import {
  isHighestTier,
  pointsToNextTier,
  progressPercentToNextTier,
} from '@/lib/loyalty/tier-service'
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
import type {
  LoyaltyAccountView,
  PointsTransactionView,
  RewardRedemptionView,
  RewardView,
  TierView,
  Tone,
} from './loyalty-types'

const TIER_TONE_MAP: Record<LoyaltyTier, Tone> = {
  bronze: 'neutral',
  silver: 'info',
  gold: 'warning',
  platinum: 'danger',
}

const TIER_ICON_GLYPH: Record<TierDefinition['iconName'], string> = {
  award: '\u2605',
  medal: '\u25C6',
  trophy: '\u2606',
  crown: '\u2660',
}

export function toTierView(tier: TierDefinition): TierView {
  return {
    id: tier.id,
    name: tier.name,
    description: tier.description,
    threshold: tier.threshold,
    multiplier: tier.multiplier,
    rank: tier.rank,
    iconName: tier.iconName,
    badgeClass: tier.badgeClass,
    textClass: tier.textClass,
    ringClass: tier.ringClass,
    perks: tier.perks,
    freeShipping: tier.freeShipping,
    freeShippingThreshold: tier.freeShippingThreshold,
    birthdayDiscountPercent: tier.birthdayDiscountPercent,
    earlyAccessHours: tier.earlyAccessHours,
    prioritySupport: tier.prioritySupport,
    concierge: tier.concierge,
    exclusiveDrops: tier.exclusiveDrops,
    freeReturns: tier.freeReturns,
    doublePointsEvents: tier.doublePointsEvents,
    pointsBonusPercent: tier.pointsBonusPercent,
    tone: TIER_TONE_MAP[tier.id],
  }
}

export function toTierViewById(tier: LoyaltyTier): TierView {
  return toTierView(getTierDefinition(tier))
}

export function tierIconGlyph(iconName: TierDefinition['iconName']): string {
  return TIER_ICON_GLYPH[iconName]
}

export function toAccountView(account: LoyaltyAccount): LoyaltyAccountView {
  const tierDef = getTierDefinition(account.tier)
  const tierView = toTierView(tierDef)
  const next = getNextTier(account.tier)
  const nextTier = next ? toTierView(next) : null
  const toNext = next ? pointsToNextTier(account) : 0
  const progress = next ? progressPercentToNextTier(account) : 100
  return {
    id: account.id,
    customerId: account.customerId,
    customerEmail: account.customerEmail,
    ...(account.customerName !== undefined ? { customerName: account.customerName } : {}),
    tier: account.tier,
    tierName: account.tier.charAt(0).toUpperCase() + account.tier.slice(1),
    tierView,
    pointsBalance: account.pointsBalance,
    pointsBalanceLabel: formatPoints(account.pointsBalance),
    lifetimePoints: account.lifetimePoints,
    lifetimePointsLabel: formatPoints(account.lifetimePoints),
    pointsRedeemed: account.pointsRedeemed,
    pointsRedeemedLabel: formatPoints(account.pointsRedeemed),
    pointsExpired: account.pointsExpired,
    pointsExpiredLabel: formatPoints(account.pointsExpired),
    lifetimeSpend: account.lifetimeSpend,
    currency: account.currency,
    currencyLabel: account.currency,
    lifetimeSpendLabel: formatCurrencyAmount(account.lifetimeSpend, account.currency),
    joinedAt: account.joinedAt,
    lastActivityAt: account.lastActivityAt,
    ...(account.lastTierUpgradeAt !== undefined ? { lastTierUpgradeAt: account.lastTierUpgradeAt } : {}),
    ...(account.birthday !== undefined ? { birthday: account.birthday } : {}),
    ...(account.referredBy !== undefined ? { referredBy: account.referredBy } : {}),
    ...(account.referralCode !== undefined ? { referralCode: account.referralCode } : {}),
    ...(account.notes !== undefined ? { notes: account.notes } : {}),
    active: account.active,
    optedInMarketing: account.optedInMarketing,
    progressPercent: progress,
    pointsToNextTier: toNext,
    nextTier,
    isHighestTier: isHighestTier(account.tier),
    createdAt: account.createdAt,
    updatedAt: account.updatedAt,
  }
}

export function toTransactionView(tx: PointsTransaction): PointsTransactionView {
  return {
    id: tx.id,
    accountId: tx.accountId,
    customerId: tx.customerId,
    type: tx.type,
    typeLabel: transactionTypeLabel(tx.type),
    typeTone: transactionTypeTone(tx.type) as Tone,
    typeSign: transactionTypeSign(tx.type),
    amount: tx.amount,
    amountLabel: formatPoints(tx.amount),
    balanceAfter: tx.balanceAfter,
    balanceAfterLabel: formatPoints(tx.balanceAfter),
    source: tx.source,
    sourceLabel: sourceLabel(tx.source),
    ...(tx.sourceId !== undefined ? { sourceId: tx.sourceId } : {}),
    description: tx.description,
    ...(tx.expiresAt !== undefined ? { expiresAt: tx.expiresAt } : {}),
    ...(tx.redeemedRewardId !== undefined ? { redeemedRewardId: tx.redeemedRewardId } : {}),
    ...(tx.issuedBy !== undefined ? { issuedBy: tx.issuedBy } : {}),
    createdAt: tx.createdAt,
  }
}

export function toRewardView(reward: Reward, currentTier?: LoyaltyTier, balance?: number): RewardView {
  const isLocked = reward.minTier !== undefined
    ? !tierMeetsRequirement(currentTier ?? 'bronze', reward.minTier)
    : false
  const costLabel = `${formatPoints(reward.cost)} pts`
  const stockLabel = reward.stock === null
    ? 'Unlimited'
    : `${reward.stock} left`
  const canAfford = balance === undefined ? true : balance >= reward.cost
  const affordabilityLabel = canAfford ? 'Affordable' : 'Not enough points'
  return {
    id: reward.id,
    code: reward.code,
    slug: reward.slug,
    name: reward.name,
    description: reward.description,
    type: reward.type,
    typeLabel: rewardTypeLabel(reward.type),
    cost: reward.cost,
    costLabel,
    value: reward.value,
    valueLabel: reward.currency ? formatCurrencyAmount(reward.value, reward.currency) : `${formatPoints(reward.value)}`,
    ...(reward.currency !== undefined ? { currency: reward.currency } : {}),
    ...(reward.minTier !== undefined ? { minTier: reward.minTier } : {}),
    ...(reward.minTier !== undefined ? { minTierName: tierName(reward.minTier) } : {}),
    ...(reward.minOrderTotal !== undefined ? { minOrderTotal: reward.minOrderTotal } : {}),
    stock: reward.stock,
    stockLabel,
    redeemedCount: reward.redeemedCount,
    ...(reward.imageUrl !== undefined ? { imageUrl: reward.imageUrl } : {}),
    ...(reward.badge !== undefined ? { badge: reward.badge } : {}),
    ...(reward.terms !== undefined ? { terms: reward.terms } : {}),
    active: reward.active,
    available: reward.active && (reward.stock === null || reward.stock > 0) && !isLocked,
    isLocked,
    affordabilityLabel,
    ...(reward.validFrom !== undefined ? { validFrom: reward.validFrom } : {}),
    ...(reward.validUntil !== undefined ? { validUntil: reward.validUntil } : {}),
    ...(reward.perCustomerLimit !== undefined ? { perCustomerLimit: reward.perCustomerLimit } : {}),
    highlight: reward.highlight,
    createdAt: reward.createdAt,
    updatedAt: reward.updatedAt,
  }
}

export function toRedemptionView(redemption: RewardRedemption): RewardRedemptionView {
  return {
    id: redemption.id,
    code: redemption.code,
    accountId: redemption.accountId,
    customerId: redemption.customerId,
    customerEmail: redemption.customerEmail,
    rewardId: redemption.rewardId,
    rewardCode: redemption.rewardCode,
    rewardName: redemption.rewardName,
    rewardType: redemption.rewardType,
    rewardTypeLabel: rewardTypeLabel(redemption.rewardType),
    pointsCost: redemption.pointsCost,
    pointsCostLabel: formatPoints(redemption.pointsCost),
    status: redemption.status,
    statusLabel: redemptionStatusLabel(redemption.status),
    statusTone: redemptionStatusTone(redemption.status) as Tone,
    isTerminal: isRedemptionTerminal(redemption.status),
    ...(redemption.discountAmount !== undefined ? { discountAmount: redemption.discountAmount } : {}),
    ...(redemption.currency !== undefined ? { currency: redemption.currency } : {}),
    expiresAt: redemption.expiresAt,
    ...(redemption.fulfilledAt !== undefined ? { fulfilledAt: redemption.fulfilledAt } : {}),
    ...(redemption.cancelledAt !== undefined ? { cancelledAt: redemption.cancelledAt } : {}),
    ...(redemption.appliedToOrderId !== undefined ? { appliedToOrderId: redemption.appliedToOrderId } : {}),
    ...(redemption.notes !== undefined ? { notes: redemption.notes } : {}),
    createdAt: redemption.createdAt,
    updatedAt: redemption.updatedAt,
  }
}

export {
  addDays,
  addMonths,
  daysBetween,
  formatCurrencyAmount,
  formatDate,
  formatDateTime,
  formatPoints,
  generateId,
  generateRedemptionCode,
  generateReferralCode,
  getNextTier,
  getTierByThreshold,
  getTierDefinition,
  isExpired,
  isHighestTier,
  isRedemptionTerminal,
  isValidCurrency,
  isValidEmail,
  pointsFromSpend,
  pointsToNextTier,
  progressPercentToNextTier,
  redemptionStatusLabel,
  redemptionStatusTone,
  rewardTypeLabel,
  sourceLabel,
  tierMeetsRequirement,
  tierName,
  tierRank,
  transactionTypeLabel,
  transactionTypeSign,
  transactionTypeTone,
}

export type {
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
}
