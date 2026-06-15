import {
  appendLoyaltyEvent,
  getAccountById,
  listTransactionsByAccount,
} from './loyalty-store'
import { getTierDefinition, getLoyaltyConfig } from './loyalty-config'
import { generateId, pointsFromSpend, addMonths, tierRank } from './loyalty-helpers'
import { NotFoundError, ValidationError, ConflictError } from './loyalty-errors'
import { reevaluateAccountTier, shouldUpgradeTier } from './tier-service'
import type {
  CreatePointsTransactionInput,
  LoyaltyAccount,
  LoyaltyStore,
  LoyaltyTier,
  PointsTransaction,
} from './loyalty-types'

const POINTS_BONUS_BY_SOURCE: Record<string, number> = {
  signup: 0,
  review: 0,
  birthday: 0,
  referral: 0,
  social_share: 0,
  campaign: 0,
  survey: 0,
  support_adjustment: 0,
  admin_adjustment: 0,
}

export function earnPoints(
  store: LoyaltyStore,
  input: CreatePointsTransactionInput & { sourceAmountCents?: number },
): { transaction: PointsTransaction; account: LoyaltyAccount; upgradedTier: LoyaltyTier | null } {
  const account = getAccountById(store, input.accountId)
  if (!account) throw new NotFoundError('LoyaltyAccount', input.accountId)
  if (!account.active) throw new ConflictError('Account is not active', 'accountId')
  if (input.amount <= 0) throw new ValidationError('Earn amount must be positive', 'amount')

  const tier = getTierDefinition(account.tier)
  const config = getLoyaltyConfig()

  const tierUpgradeBonus = Math.floor((input.amount * tier.pointsBonusPercent) / 100)
  const sourceBonus = POINTS_BONUS_BY_SOURCE[input.source] ?? 0
  const totalAmount = input.amount + tierUpgradeBonus + sourceBonus

  const balanceAfter = account.pointsBalance + totalAmount
  const lifetimePoints = account.lifetimePoints + totalAmount
  const now = new Date().toISOString()
  const expiresAt = input.expiresAt ?? (input.type === 'earn' || input.type === 'bonus'
    ? addMonths(now, config.pointsExpiryMonths)
    : undefined)

  const transaction: PointsTransaction = {
    id: generateId('pxt'),
    accountId: account.id,
    customerId: account.customerId,
    type: input.type,
    amount: totalAmount,
    balanceAfter,
    source: input.source,
    ...(input.sourceId !== undefined ? { sourceId: input.sourceId } : {}),
    description: input.description,
    ...(expiresAt !== undefined ? { expiresAt } : {}),
    ...(input.redeemedRewardId !== undefined ? { redeemedRewardId: input.redeemedRewardId } : {}),
    ...(input.issuedBy !== undefined ? { issuedBy: input.issuedBy } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    createdAt: now,
  }
  store.transactions.set(transaction.id, transaction)

  const updated: LoyaltyAccount = {
    ...account,
    pointsBalance: balanceAfter,
    lifetimePoints,
    lastActivityAt: now,
    updatedAt: now,
  }

  let upgradedTier: LoyaltyTier | null = null
  if (shouldUpgradeTier(account, lifetimePoints)) {
    const newTier = reevaluateAccountTier(updated)
    updated.tier = newTier.id
    upgradedTier = newTier.id
    if (tierRank(newTier.id) > tierRank(account.tier)) {
      updated.lastTierUpgradeAt = now
    }
  }

  store.accounts.set(updated.id, updated)
  appendLoyaltyEvent(store, 'points.earned', { transactionId: transaction.id, accountId: account.id, amount: totalAmount })
  if (upgradedTier) {
    appendLoyaltyEvent(store, 'tier.upgraded', { accountId: account.id, fromTier: account.tier, toTier: upgradedTier })
  }

  return { transaction, account: updated, upgradedTier }
}

export function redeemPoints(
  store: LoyaltyStore,
  input: { accountId: string; amount: number; description: string; sourceId?: string; redeemedRewardId?: string; issuedBy?: string },
): { transaction: PointsTransaction; account: LoyaltyAccount } {
  const account = getAccountById(store, input.accountId)
  if (!account) throw new NotFoundError('LoyaltyAccount', input.accountId)
  if (input.amount <= 0) throw new ValidationError('Redeem amount must be positive', 'amount')
  if (account.pointsBalance < input.amount) {
    throw new ConflictError(
      `Insufficient points: ${input.amount} required, ${account.pointsBalance} available`,
      'amount',
    )
  }

  const config = getLoyaltyConfig()
  if (input.amount < config.minRedemptionPoints) {
    throw new ValidationError(
      `Minimum redemption is ${config.minRedemptionPoints} points`,
      'amount',
    )
  }

  const balanceAfter = account.pointsBalance - input.amount
  const now = new Date().toISOString()
  const transaction: PointsTransaction = {
    id: generateId('pxt'),
    accountId: account.id,
    customerId: account.customerId,
    type: 'redeem',
    amount: -input.amount,
    balanceAfter,
    source: 'redemption',
    ...(input.sourceId !== undefined ? { sourceId: input.sourceId } : {}),
    description: input.description,
    ...(input.redeemedRewardId !== undefined ? { redeemedRewardId: input.redeemedRewardId } : {}),
    ...(input.issuedBy !== undefined ? { issuedBy: input.issuedBy } : {}),
    createdAt: now,
  }
  store.transactions.set(transaction.id, transaction)

  const updated: LoyaltyAccount = {
    ...account,
    pointsBalance: balanceAfter,
    pointsRedeemed: account.pointsRedeemed + input.amount,
    lastActivityAt: now,
    updatedAt: now,
  }
  store.accounts.set(updated.id, updated)
  appendLoyaltyEvent(store, 'points.redeemed', { transactionId: transaction.id, accountId: account.id, amount: input.amount })

  return { transaction, account: updated }
}

export function adjustPoints(
  store: LoyaltyStore,
  input: CreatePointsTransactionInput & { amount: number },
): { transaction: PointsTransaction; account: LoyaltyAccount } {
  const account = getAccountById(store, input.accountId)
  if (!account) throw new NotFoundError('LoyaltyAccount', input.accountId)
  if (input.amount === 0) throw new ValidationError('Adjustment amount cannot be zero', 'amount')
  if (input.amount < 0 && account.pointsBalance + input.amount < 0) {
    throw new ConflictError(
      `Adjustment would result in negative balance (${account.pointsBalance + input.amount})`,
      'amount',
    )
  }

  const balanceAfter = account.pointsBalance + input.amount
  const lifetimePoints = Math.max(0, account.lifetimePoints + input.amount)
  const now = new Date().toISOString()
  const transaction: PointsTransaction = {
    id: generateId('pxt'),
    accountId: account.id,
    customerId: account.customerId,
    type: input.type,
    amount: input.amount,
    balanceAfter,
    source: input.source,
    ...(input.sourceId !== undefined ? { sourceId: input.sourceId } : {}),
    description: input.description,
    ...(input.issuedBy !== undefined ? { issuedBy: input.issuedBy } : {}),
    ...(input.metadata !== undefined ? { metadata: input.metadata } : {}),
    createdAt: now,
  }
  store.transactions.set(transaction.id, transaction)

  const updated: LoyaltyAccount = {
    ...account,
    pointsBalance: balanceAfter,
    lifetimePoints,
    lastActivityAt: now,
    updatedAt: now,
  }
  store.accounts.set(updated.id, updated)
  appendLoyaltyEvent(store, 'points.adjusted', { transactionId: transaction.id, accountId: account.id, amount: input.amount })

  return { transaction, account: updated }
}

export function expirePoints(
  store: LoyaltyStore,
  account: LoyaltyAccount,
  expiredAmount: number,
  reason: string,
): PointsTransaction | null {
  if (expiredAmount <= 0) return null
  if (account.pointsBalance < expiredAmount) {
    expiredAmount = account.pointsBalance
  }
  if (expiredAmount <= 0) return null

  const balanceAfter = account.pointsBalance - expiredAmount
  const now = new Date().toISOString()
  const transaction: PointsTransaction = {
    id: generateId('pxt'),
    accountId: account.id,
    customerId: account.customerId,
    type: 'expire',
    amount: -expiredAmount,
    balanceAfter,
    source: 'expiry',
    description: reason,
    ...(account.id !== undefined ? { sourceId: account.id } : {}),
    createdAt: now,
  }
  store.transactions.set(transaction.id, transaction)

  const updated: LoyaltyAccount = {
    ...account,
    pointsBalance: balanceAfter,
    pointsExpired: account.pointsExpired + expiredAmount,
    lastActivityAt: now,
    updatedAt: now,
  }
  store.accounts.set(updated.id, updated)
  appendLoyaltyEvent(store, 'points.expired', { transactionId: transaction.id, accountId: account.id, amount: expiredAmount })

  return transaction
}

export function pointsForOrder(
  orderSubtotalCents: number,
  tier: LoyaltyTier,
): number {
  const def = getTierDefinition(tier)
  const config = getLoyaltyConfig()
  return pointsFromSpend(orderSubtotalCents, def.multiplier, config.pointsPerDollar)
}

export function getExpiringPoints(
  store: LoyaltyStore,
  accountId: string,
  withinDays: number,
  nowIso?: string,
): { totalExpiring: number; transactions: PointsTransaction[] } {
  const now = nowIso ? new Date(nowIso) : new Date()
  const horizon = new Date(now.getTime() + withinDays * 24 * 60 * 60 * 1000)
  const txns = listTransactionsByAccount(store, accountId)
  let total = 0
  const expiring: PointsTransaction[] = []
  for (const t of txns) {
    if (t.type !== 'earn' && t.type !== 'bonus') continue
    if (!t.expiresAt) continue
    const exp = new Date(t.expiresAt)
    if (exp.getTime() > now.getTime() && exp.getTime() <= horizon.getTime()) {
      total += t.amount
      expiring.push(t)
    }
  }
  return { totalExpiring: total, transactions: expiring }
}

export function getAccountBalance(store: LoyaltyStore, accountId: string): number {
  const account = getAccountById(store, accountId)
  return account?.pointsBalance ?? 0
}

export function getLifetimePoints(store: LoyaltyStore, accountId: string): number {
  const account = getAccountById(store, accountId)
  return account?.lifetimePoints ?? 0
}
