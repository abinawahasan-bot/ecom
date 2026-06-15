import type {
  LoyaltyAccount,
  LoyaltyStore,
  PointsTransaction,
  Reward,
  RewardRedemption,
} from './loyalty-types'

export function createLoyaltyStore(): LoyaltyStore {
  return {
    accounts: new Map(),
    transactions: new Map(),
    rewards: new Map(),
    redemptions: new Map(),
    transactionSequence: 0,
    redemptionSequence: 0,
    rewardSequence: 0,
    events: [],
  }
}

export function getAccountById(store: LoyaltyStore, accountId: string): LoyaltyAccount | undefined {
  return store.accounts.get(accountId)
}

export function getAccountByCustomerId(
  store: LoyaltyStore,
  customerId: string,
): LoyaltyAccount | undefined {
  for (const account of store.accounts.values()) {
    if (account.customerId === customerId) {
      return account
    }
  }
  return undefined
}

export function listAccounts(store: LoyaltyStore): LoyaltyAccount[] {
  return Array.from(store.accounts.values()).sort((a, b) =>
    b.lifetimePoints - a.lifetimePoints,
  )
}

export function listTransactionsByAccount(
  store: LoyaltyStore,
  accountId: string,
): PointsTransaction[] {
  return Array.from(store.transactions.values())
    .filter((t) => t.accountId === accountId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listTransactionsByCustomer(
  store: LoyaltyStore,
  customerId: string,
): PointsTransaction[] {
  return Array.from(store.transactions.values())
    .filter((t) => t.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listAllTransactions(store: LoyaltyStore): PointsTransaction[] {
  return Array.from(store.transactions.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}

export function listActiveRewards(store: LoyaltyStore): Reward[] {
  return Array.from(store.rewards.values())
    .filter((r) => r.active)
    .sort((a, b) => a.cost - b.cost)
}

export function listAllRewards(store: LoyaltyStore): Reward[] {
  return Array.from(store.rewards.values()).sort((a, b) => a.cost - b.cost)
}

export function listRedemptionsByAccount(
  store: LoyaltyStore,
  accountId: string,
): RewardRedemption[] {
  return Array.from(store.redemptions.values())
    .filter((r) => r.accountId === accountId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listRedemptionsByCustomer(
  store: LoyaltyStore,
  customerId: string,
): RewardRedemption[] {
  return Array.from(store.redemptions.values())
    .filter((r) => r.customerId === customerId)
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listAllRedemptions(store: LoyaltyStore): RewardRedemption[] {
  return Array.from(store.redemptions.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt),
  )
}

export function nextTransactionSequence(store: LoyaltyStore): number {
  store.transactionSequence += 1
  return store.transactionSequence
}

export function nextRedemptionSequence(store: LoyaltyStore): number {
  store.redemptionSequence += 1
  return store.redemptionSequence
}

export function nextRewardSequence(store: LoyaltyStore): number {
  store.rewardSequence += 1
  return store.rewardSequence
}

export function appendLoyaltyEvent(
  store: LoyaltyStore,
  type: string,
  payload: unknown,
): void {
  store.events.push({
    id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    occurredAt: new Date().toISOString(),
  })
}
