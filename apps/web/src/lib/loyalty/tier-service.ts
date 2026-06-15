import { getAllTierDefinitions, getTierByThreshold, getTierDefinition, getNextTier, getLoyaltyConfig } from './loyalty-config'
import { tierRank } from './loyalty-helpers'
import type { LoyaltyAccount, LoyaltyTier, TierDefinition } from './loyalty-types'

export function evaluateTier(lifetimePoints: number): TierDefinition {
  return getTierByThreshold(lifetimePoints)
}

export function reevaluateAccountTier(account: LoyaltyAccount): TierDefinition {
  return evaluateTier(account.lifetimePoints)
}

export function getNextTierForAccount(account: LoyaltyAccount): TierDefinition | null {
  return getNextTier(account.tier)
}

export function pointsToNextTier(account: LoyaltyAccount): number {
  const next = getNextTierForAccount(account)
  if (!next) return 0
  return Math.max(0, next.threshold - account.lifetimePoints)
}

export function progressPercentToNextTier(account: LoyaltyAccount): number {
  const current = getTierDefinition(account.tier)
  const next = getNextTierForAccount(account)
  if (!next) return 100
  const range = next.threshold - current.threshold
  if (range <= 0) return 100
  const earned = account.lifetimePoints - current.threshold
  return Math.max(0, Math.min(100, Math.floor((earned / range) * 100)))
}

export function shouldUpgradeTier(account: LoyaltyAccount, newLifetimePoints: number): boolean {
  const current = getTierDefinition(account.tier)
  const candidate = evaluateTier(newLifetimePoints)
  return tierRank(candidate.id) > tierRank(current.id)
}

export function canAccessReward(
  account: LoyaltyAccount,
  rewardMinTier: LoyaltyTier | undefined,
): boolean {
  if (!rewardMinTier) return true
  return tierRank(account.tier) >= tierRank(rewardMinTier)
}

export function getAccountPerks(account: LoyaltyAccount): TierDefinition {
  return getTierDefinition(account.tier)
}

export function getAllTiers(): TierDefinition[] {
  return getAllTierDefinitions()
}

export function getLoyaltyConfigSnapshot(): ReturnType<typeof getLoyaltyConfig> {
  return getLoyaltyConfig()
}

export function isHighestTier(tier: LoyaltyTier): boolean {
  return getNextTier(tier) === null
}
