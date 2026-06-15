import { appendLoyaltyEvent, listActiveRewards, listAllRewards } from './loyalty-store'
import { generateId } from './loyalty-helpers'
import { NotFoundError, ValidationError, DuplicateError, RewardUnavailableError } from './loyalty-errors'
import { tierMeetsRequirement } from './loyalty-helpers'
import type {
  CreateRewardInput,
  LoyaltyAccount,
  LoyaltyStore,
  Reward,
  UpdateRewardInput,
} from './loyalty-types'

export function createReward(store: LoyaltyStore, input: CreateRewardInput): Reward {
  if (!input.name || input.name.trim().length === 0) {
    throw new ValidationError('Reward name is required', 'name')
  }
  if (!input.code || input.code.trim().length === 0) {
    throw new ValidationError('Reward code is required', 'code')
  }
  if (input.cost < 0) throw new ValidationError('Reward cost cannot be negative', 'cost')
  if (input.value < 0) throw new ValidationError('Reward value cannot be negative', 'value')

  for (const r of store.rewards.values()) {
    if (r.code === input.code) throw new DuplicateError('Reward', 'code')
    if (r.slug === input.slug) throw new DuplicateError('Reward', 'slug')
  }

  const now = new Date().toISOString()
  const reward: Reward = {
    id: generateId('rwd'),
    code: input.code,
    slug: input.slug,
    name: input.name,
    description: input.description,
    type: input.type,
    cost: Math.floor(input.cost),
    value: Math.floor(input.value),
    ...(input.currency !== undefined ? { currency: input.currency } : {}),
    ...(input.minTier !== undefined ? { minTier: input.minTier } : {}),
    ...(input.minOrderTotal !== undefined ? { minOrderTotal: input.minOrderTotal } : {}),
    stock: input.stock ?? null,
    redeemedCount: 0,
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    ...(input.badge !== undefined ? { badge: input.badge } : {}),
    ...(input.terms !== undefined ? { terms: input.terms } : {}),
    active: true,
    ...(input.validFrom !== undefined ? { validFrom: input.validFrom } : {}),
    ...(input.validUntil !== undefined ? { validUntil: input.validUntil } : {}),
    ...(input.perCustomerLimit !== undefined ? { perCustomerLimit: input.perCustomerLimit } : {}),
    highlight: input.highlight ?? false,
    createdAt: now,
    updatedAt: now,
  }
  store.rewards.set(reward.id, reward)
  appendLoyaltyEvent(store, 'reward.created', { rewardId: reward.id, code: reward.code })
  return reward
}

export function updateReward(store: LoyaltyStore, id: string, input: UpdateRewardInput): Reward {
  const existing = store.rewards.get(id)
  if (!existing) throw new NotFoundError('Reward', id)

  const updated: Reward = {
    ...existing,
    ...(input.name !== undefined ? { name: input.name } : {}),
    ...(input.description !== undefined ? { description: input.description } : {}),
    ...(input.cost !== undefined ? { cost: Math.floor(input.cost) } : {}),
    ...(input.value !== undefined ? { value: Math.floor(input.value) } : {}),
    ...(input.minTier !== undefined ? { minTier: input.minTier } : {}),
    ...(input.minOrderTotal !== undefined ? { minOrderTotal: input.minOrderTotal } : {}),
    ...(input.stock !== undefined ? { stock: input.stock } : {}),
    ...(input.imageUrl !== undefined ? { imageUrl: input.imageUrl } : {}),
    ...(input.badge !== undefined ? { badge: input.badge } : {}),
    ...(input.terms !== undefined ? { terms: input.terms } : {}),
    ...(input.active !== undefined ? { active: input.active } : {}),
    ...(input.validFrom !== undefined ? { validFrom: input.validFrom } : {}),
    ...(input.validUntil !== undefined ? { validUntil: input.validUntil } : {}),
    ...(input.perCustomerLimit !== undefined ? { perCustomerLimit: input.perCustomerLimit } : {}),
    ...(input.highlight !== undefined ? { highlight: input.highlight } : {}),
    updatedAt: new Date().toISOString(),
  }
  store.rewards.set(updated.id, updated)
  appendLoyaltyEvent(store, 'reward.updated', { rewardId: updated.id })
  return updated
}

export function archiveReward(store: LoyaltyStore, id: string): Reward {
  const existing = store.rewards.get(id)
  if (!existing) throw new NotFoundError('Reward', id)
  const updated: Reward = { ...existing, active: false, updatedAt: new Date().toISOString() }
  store.rewards.set(updated.id, updated)
  appendLoyaltyEvent(store, 'reward.archived', { rewardId: updated.id })
  return updated
}

export function getReward(store: LoyaltyStore, id: string): Reward {
  const r = store.rewards.get(id)
  if (!r) throw new NotFoundError('Reward', id)
  return r
}

export function getRewardByCode(store: LoyaltyStore, code: string): Reward | undefined {
  for (const r of store.rewards.values()) {
    if (r.code === code) return r
  }
  return undefined
}

export function listCatalog(store: LoyaltyStore, includeInactive: boolean = false): Reward[] {
  return includeInactive ? listAllRewards(store) : listActiveRewards(store)
}

export function isRewardAvailable(
  reward: Reward,
  account: LoyaltyAccount,
  nowIso: string,
): { available: boolean; reason?: string } {
  if (!reward.active) return { available: false, reason: 'Reward is no longer available' }
  if (reward.stock !== null && reward.stock <= 0) {
    return { available: false, reason: 'Reward is out of stock' }
  }
  if (reward.validFrom && new Date(reward.validFrom).getTime() > new Date(nowIso).getTime()) {
    return { available: false, reason: 'Reward is not yet available' }
  }
  if (reward.validUntil && new Date(reward.validUntil).getTime() < new Date(nowIso).getTime()) {
    return { available: false, reason: 'Reward has expired' }
  }
  if (reward.minTier && !tierMeetsRequirement(account.tier, reward.minTier)) {
    return { available: false, reason: `Requires ${reward.minTier} tier` }
  }
  return { available: true }
}

export function getAvailableRewardsForAccount(
  store: LoyaltyStore,
  account: LoyaltyAccount,
  nowIso: string,
): Reward[] {
  return listActiveRewards(store).filter(
    (r) => isRewardAvailable(r, account, nowIso).available,
  )
}

export function getLockedRewardsForAccount(
  store: LoyaltyStore,
  account: LoyaltyAccount,
): Reward[] {
  return listActiveRewards(store).filter(
    (r) => !tierMeetsRequirement(account.tier, r.minTier),
  )
}

export function canAffordReward(account: LoyaltyAccount, reward: Reward): boolean {
  return account.pointsBalance >= reward.cost
}

export function assertCanRedeem(
  _store: LoyaltyStore,
  account: LoyaltyAccount,
  reward: Reward,
  nowIso: string,
): void {
  const check = isRewardAvailable(reward, account, nowIso)
  if (!check.available) {
    throw new RewardUnavailableError(check.reason ?? 'Reward unavailable')
  }
  if (account.pointsBalance < reward.cost) {
    throw new RewardUnavailableError(
      `Insufficient points: ${reward.cost} required, ${account.pointsBalance} available`,
      'pointsBalance',
    )
  }
}

export function incrementRedemptionCount(store: LoyaltyStore, rewardId: string): void {
  const r = store.rewards.get(rewardId)
  if (!r) return
  const updated: Reward = {
    ...r,
    redeemedCount: r.redeemedCount + 1,
    ...(r.stock !== null ? { stock: Math.max(0, r.stock - 1) } : {}),
    updatedAt: new Date().toISOString(),
  }
  store.rewards.set(updated.id, updated)
}
