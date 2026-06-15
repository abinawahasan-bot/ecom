import { generateId } from './loyalty-helpers'
import type { LoyaltyAccount, LoyaltyTier, PointsTransaction, Reward, RewardRedemption } from './loyalty-types'

export type LoyaltyDomainEvent =
  | { id: string; type: 'loyalty.account_created'; occurredAt: string; payload: { accountId: string; customerId: string; tier: LoyaltyTier } }
  | { id: string; type: 'loyalty.points_earned'; occurredAt: string; payload: { transactionId: string; accountId: string; amount: number; source: string } }
  | { id: string; type: 'loyalty.points_redeemed'; occurredAt: string; payload: { transactionId: string; accountId: string; amount: number; redemptionId?: string } }
  | { id: string; type: 'loyalty.points_adjusted'; occurredAt: string; payload: { transactionId: string; accountId: string; amount: number; reason: string } }
  | { id: string; type: 'loyalty.points_expired'; occurredAt: string; payload: { transactionId: string; accountId: string; amount: number } }
  | { id: string; type: 'loyalty.tier_upgraded'; occurredAt: string; payload: { accountId: string; fromTier: LoyaltyTier; toTier: LoyaltyTier; lifetimePoints: number } }
  | { id: string; type: 'loyalty.reward_created'; occurredAt: string; payload: { rewardId: string; code: string; cost: number } }
  | { id: string; type: 'loyalty.reward_updated'; occurredAt: string; payload: { rewardId: string } }
  | { id: string; type: 'loyalty.reward_archived'; occurredAt: string; payload: { rewardId: string } }
  | { id: string; type: 'loyalty.redemption_created'; occurredAt: string; payload: { redemptionId: string; accountId: string; rewardId: string; pointsCost: number } }
  | { id: string; type: 'loyalty.redemption_fulfilled'; occurredAt: string; payload: { redemptionId: string; accountId: string; appliedToOrderId?: string } }
  | { id: string; type: 'loyalty.redemption_cancelled'; occurredAt: string; payload: { redemptionId: string; accountId: string; reason?: string } }
  | { id: string; type: 'loyalty.redemption_expired'; occurredAt: string; payload: { redemptionId: string; accountId: string } }

function makeEvent<T extends LoyaltyDomainEvent['type']>(
  type: T,
  payload: Extract<LoyaltyDomainEvent, { type: T }>['payload'],
): Extract<LoyaltyDomainEvent, { type: T }> {
  return {
    id: generateId('evt'),
    type,
    occurredAt: new Date().toISOString(),
    payload,
  } as Extract<LoyaltyDomainEvent, { type: T }>
}

export function eventFromAccountCreated(account: LoyaltyAccount): LoyaltyDomainEvent {
  return makeEvent('loyalty.account_created', { accountId: account.id, customerId: account.customerId, tier: account.tier })
}

export function eventFromTransaction(t: PointsTransaction): LoyaltyDomainEvent {
  if (t.type === 'earn' || t.type === 'bonus') {
    return makeEvent('loyalty.points_earned', {
      transactionId: t.id,
      accountId: t.accountId,
      amount: t.amount,
      source: t.source,
    })
  }
  if (t.type === 'redeem') {
    return makeEvent('loyalty.points_redeemed', {
      transactionId: t.id,
      accountId: t.accountId,
      amount: Math.abs(t.amount),
      ...(t.redeemedRewardId !== undefined ? { redemptionId: t.redeemedRewardId } : {}),
    })
  }
  if (t.type === 'adjust') {
    return makeEvent('loyalty.points_adjusted', {
      transactionId: t.id,
      accountId: t.accountId,
      amount: t.amount,
      reason: t.description,
    })
  }
  if (t.type === 'expire') {
    return makeEvent('loyalty.points_expired', {
      transactionId: t.id,
      accountId: t.accountId,
      amount: Math.abs(t.amount),
    })
  }
  return makeEvent('loyalty.points_adjusted', {
    transactionId: t.id,
    accountId: t.accountId,
    amount: t.amount,
    reason: t.description,
  })
}

export function eventFromTierUpgrade(
  account: LoyaltyAccount,
  fromTier: LoyaltyTier,
  toTier: LoyaltyTier,
): LoyaltyDomainEvent {
  return makeEvent('loyalty.tier_upgraded', {
    accountId: account.id,
    fromTier,
    toTier,
    lifetimePoints: account.lifetimePoints,
  })
}

export function eventFromRewardCreated(reward: Reward): LoyaltyDomainEvent {
  return makeEvent('loyalty.reward_created', { rewardId: reward.id, code: reward.code, cost: reward.cost })
}

export function eventFromRedemption(r: RewardRedemption): LoyaltyDomainEvent {
  if (r.status === 'pending') {
    return makeEvent('loyalty.redemption_created', {
      redemptionId: r.id,
      accountId: r.accountId,
      rewardId: r.rewardId,
      pointsCost: r.pointsCost,
    })
  }
  if (r.status === 'fulfilled') {
    return makeEvent('loyalty.redemption_fulfilled', {
      redemptionId: r.id,
      accountId: r.accountId,
      ...(r.appliedToOrderId !== undefined ? { appliedToOrderId: r.appliedToOrderId } : {}),
    })
  }
  if (r.status === 'cancelled') {
    return makeEvent('loyalty.redemption_cancelled', {
      redemptionId: r.id,
      accountId: r.accountId,
      ...(r.notes !== undefined ? { reason: r.notes } : {}),
    })
  }
  return makeEvent('loyalty.redemption_expired', {
    redemptionId: r.id,
    accountId: r.accountId,
  })
}
