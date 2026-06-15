import { appendLoyaltyEvent, getAccountById, listRedemptionsByAccount, listRedemptionsByCustomer } from './loyalty-store'
import { addDays, generateId, generateRedemptionCode, isRedemptionTerminal } from './loyalty-helpers'
import { NotFoundError, ValidationError, RedemptionStateError, InsufficientPointsError, RewardUnavailableError } from './loyalty-errors'
import { getLoyaltyConfig } from './loyalty-config'
import { assertCanRedeem, getReward, incrementRedemptionCount } from './reward-service'
import { redeemPoints } from './points-service'
import type {
  LoyaltyStore,
  RedeemRewardInput,
  RewardRedemption,
  RedemptionStatus,
  TransitionRedemptionInput,
} from './loyalty-types'

export function canTransitionRedemptionStatus(
  from: RedemptionStatus,
  to: RedemptionStatus,
): boolean {
  if (isRedemptionTerminal(from)) return false
  if (from === 'pending' && to === 'fulfilled') return true
  if (from === 'pending' && to === 'cancelled') return true
  if (from === 'pending' && to === 'expired') return true
  return false
}

export function redeemReward(
  store: LoyaltyStore,
  input: RedeemRewardInput,
  nowIso?: string,
): RewardRedemption {
  const now = nowIso ?? new Date().toISOString()
  const account = getAccountById(store, input.accountId)
  if (!account) throw new NotFoundError('LoyaltyAccount', input.accountId)
  if (!account.active) throw new ValidationError('Account is not active', 'accountId')
  if (account.customerId !== input.customerId) {
    throw new ValidationError('Customer ID does not match account', 'customerId')
  }

  const reward = getReward(store, input.rewardId)
  assertCanRedeem(store, account, reward, now)

  const config = getLoyaltyConfig()
  const expiresAt = addDays(now, config.redemptionExpiryDays)
  const code = generateRedemptionCode(config.redemptionCodeLength)

  const { account: updatedAccount } = redeemPoints(store, {
    accountId: account.id,
    amount: reward.cost,
    description: `Redeemed: ${reward.name}`,
    sourceId: reward.id,
    redeemedRewardId: reward.id,
  })

  incrementRedemptionCount(store, reward.id)

  const redemption: RewardRedemption = {
    id: generateId('rdm'),
    code,
    accountId: account.id,
    customerId: account.customerId,
    customerEmail: account.customerEmail,
    rewardId: reward.id,
    rewardCode: reward.code,
    rewardName: reward.name,
    rewardType: reward.type,
    pointsCost: reward.cost,
    status: 'pending',
    ...(reward.value !== undefined ? { discountAmount: reward.value } : {}),
    ...(reward.currency !== undefined ? { currency: reward.currency } : {}),
    expiresAt,
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    createdAt: now,
    updatedAt: now,
  }
  store.redemptions.set(redemption.id, redemption)
  appendLoyaltyEvent(store, 'redemption.created', { redemptionId: redemption.id, accountId: account.id, rewardId: reward.id })

  void updatedAccount
  return redemption
}

export function transitionRedemption(
  store: LoyaltyStore,
  id: string,
  input: TransitionRedemptionInput,
  nowIso?: string,
): RewardRedemption {
  const now = nowIso ?? new Date().toISOString()
  const existing = store.redemptions.get(id)
  if (!existing) throw new NotFoundError('RewardRedemption', id)
  if (!canTransitionRedemptionStatus(existing.status, input.status)) {
    throw new RedemptionStateError(existing.status, input.status)
  }

  const updated: RewardRedemption = {
    ...existing,
    status: input.status,
    ...(input.appliedToOrderId !== undefined ? { appliedToOrderId: input.appliedToOrderId } : {}),
    ...(input.discountAmount !== undefined ? { discountAmount: input.discountAmount } : {}),
    ...(input.notes !== undefined ? { notes: input.notes } : {}),
    updatedAt: now,
    ...(input.status === 'fulfilled' ? { fulfilledAt: now } : {}),
    ...(input.status === 'cancelled' ? { cancelledAt: now } : {}),
  }
  store.redemptions.set(updated.id, updated)
  appendLoyaltyEvent(store, 'redemption.transitioned', { redemptionId: updated.id, from: existing.status, to: input.status, reason: input.reason })
  return updated
}

export function cancelRedemption(store: LoyaltyStore, id: string, reason?: string, nowIso?: string): RewardRedemption {
  const input: TransitionRedemptionInput = {
    status: 'cancelled',
    ...(reason !== undefined ? { reason, notes: reason } : {}),
  }
  return transitionRedemption(store, id, input, nowIso)
}

export function fulfillRedemption(store: LoyaltyStore, id: string, appliedToOrderId?: string, nowIso?: string): RewardRedemption {
  return transitionRedemption(
    store,
    id,
    { status: 'fulfilled', ...(appliedToOrderId !== undefined ? { appliedToOrderId } : {}) },
    nowIso,
  )
}

export function getRedemption(store: LoyaltyStore, id: string): RewardRedemption {
  const r = store.redemptions.get(id)
  if (!r) throw new NotFoundError('RewardRedemption', id)
  return r
}

export function getRedemptionByCode(store: LoyaltyStore, code: string): RewardRedemption | undefined {
  for (const r of store.redemptions.values()) {
    if (r.code === code) return r
  }
  return undefined
}

export function getActiveRedemptionsForAccount(store: LoyaltyStore, accountId: string): RewardRedemption[] {
  return listRedemptionsByAccount(store, accountId).filter((r) => !isRedemptionTerminal(r.status))
}

export function getCustomerRedemptions(store: LoyaltyStore, customerId: string): RewardRedemption[] {
  return listRedemptionsByCustomer(store, customerId)
}

export function expireOldRedemptions(store: LoyaltyStore, nowIso: string): RewardRedemption[] {
  const expired: RewardRedemption[] = []
  for (const r of Array.from(store.redemptions.values())) {
    if (r.status === 'pending' && new Date(r.expiresAt).getTime() <= new Date(nowIso).getTime()) {
      const updated = transitionRedemption(store, r.id, { status: 'expired', reason: 'Auto-expired' }, nowIso)
      expired.push(updated)
    }
  }
  return expired
}

export { InsufficientPointsError, RewardUnavailableError }
