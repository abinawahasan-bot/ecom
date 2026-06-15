import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act } from 'react'
import { useLoyaltyStore } from './loyalty-store'
import {
  toAccountView,
  toRedemptionView,
  toRewardView,
  toTransactionView,
} from './loyalty-helpers'
import {
  buildAccount,
  buildRedemption,
  buildReward,
  buildTransaction,
} from './loyalty-test-fixtures'

const SAMPLE_ACCOUNT = toAccountView(
  buildAccount({ id: 'acc-1', customerId: 'cust-1', customerEmail: 'jane@meridian.shop', tier: 'silver', pointsBalance: 1250, lifetimePoints: 1500 }),
)
const SAMPLE_TRANSACTION = toTransactionView(
  buildTransaction({ id: 'pxt-1', accountId: 'acc-1', customerId: 'cust-1', type: 'earn', amount: 150, balanceAfter: 1250, source: 'order' }),
)
const SAMPLE_REWARD = toRewardView(
  buildReward({ id: 'rwd-1', cost: 100, value: 1000, stock: 50 }),
  'silver',
  1250,
)
const SAMPLE_REDEMPTION = toRedemptionView(
  buildRedemption({ id: 'rdm-1', accountId: 'acc-1', rewardId: 'rwd-1', status: 'pending' }),
)

function resetStore() {
  act(() => {
    useLoyaltyStore.getState().reset('cust-1')
  })
}

describe('useLoyaltyStore', () => {
  beforeEach(() => {
    resetStore()
  })

  afterEach(() => {
    resetStore()
  })

  it('initializes with safe defaults', () => {
    const state = useLoyaltyStore.getState()
    expect(state.customerId).toBe('cust-1')
    expect(state.account).toBeNull()
    expect(state.transactions).toEqual([])
    expect(state.rewards).toEqual([])
    expect(state.redemptions).toEqual([])
    expect(state.activeTab).toBe('account')
    expect(state.selectedRewardId).toBeNull()
    expect(state.selectedRedemptionId).toBeNull()
    expect(state.isLoading).toBe(false)
    expect(state.error).toBeNull()
  })

  it('exposes all required setters', () => {
    const state = useLoyaltyStore.getState()
    expect(typeof state.setActiveTab).toBe('function')
    expect(typeof state.setSelectedReward).toBe('function')
    expect(typeof state.setSelectedRedemption).toBe('function')
    expect(typeof state.setLoading).toBe('function')
    expect(typeof state.setError).toBe('function')
    expect(typeof state.setAccountView).toBe('function')
    expect(typeof state.setTransactionsView).toBe('function')
    expect(typeof state.setRewardsView).toBe('function')
    expect(typeof state.setRedemptionsView).toBe('function')
    expect(typeof state.dispatch).toBe('function')
    expect(typeof state.reset).toBe('function')
  })

  it('updates active tab', () => {
    act(() => useLoyaltyStore.getState().setActiveTab('rewards'))
    expect(useLoyaltyStore.getState().activeTab).toBe('rewards')
  })

  it('updates selected reward id', () => {
    act(() => useLoyaltyStore.getState().setSelectedReward('rwd-1'))
    expect(useLoyaltyStore.getState().selectedRewardId).toBe('rwd-1')
    act(() => useLoyaltyStore.getState().setSelectedReward(null))
    expect(useLoyaltyStore.getState().selectedRewardId).toBeNull()
  })

  it('updates selected redemption id', () => {
    act(() => useLoyaltyStore.getState().setSelectedRedemption('rdm-1'))
    expect(useLoyaltyStore.getState().selectedRedemptionId).toBe('rdm-1')
  })

  it('updates loading flag', () => {
    act(() => useLoyaltyStore.getState().setLoading(true))
    expect(useLoyaltyStore.getState().isLoading).toBe(true)
  })

  it('updates error string', () => {
    act(() => useLoyaltyStore.getState().setError('boom'))
    expect(useLoyaltyStore.getState().error).toBe('boom')
  })

  it('updates account view', () => {
    act(() => useLoyaltyStore.getState().setAccountView(SAMPLE_ACCOUNT))
    expect(useLoyaltyStore.getState().account).toBe(SAMPLE_ACCOUNT)
  })

  it('updates transactions view', () => {
    act(() => useLoyaltyStore.getState().setTransactionsView([SAMPLE_TRANSACTION]))
    expect(useLoyaltyStore.getState().transactions).toHaveLength(1)
  })

  it('updates rewards view', () => {
    act(() => useLoyaltyStore.getState().setRewardsView([SAMPLE_REWARD]))
    expect(useLoyaltyStore.getState().rewards).toHaveLength(1)
  })

  it('updates redemptions view', () => {
    act(() => useLoyaltyStore.getState().setRedemptionsView([SAMPLE_REDEMPTION]))
    expect(useLoyaltyStore.getState().redemptions).toHaveLength(1)
  })

  it('dispatches SET_ACCOUNT from domain account', () => {
    const domainAccount = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 800 })
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account: domainAccount }),
    )
    const state = useLoyaltyStore.getState()
    expect(state.account?.id).toBe('acc-1')
    expect(state.account?.tier).toBe('silver')
    expect(state.account?.pointsBalance).toBe(800)
  })

  it('dispatches SET_TRANSACTIONS from domain transactions', () => {
    const tx = buildTransaction({ id: 'pxt-9', accountId: 'acc-1', customerId: 'cust-1', type: 'bonus', amount: 50, balanceAfter: 1300, source: 'referral' })
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_TRANSACTIONS', transactions: [tx] }),
    )
    expect(useLoyaltyStore.getState().transactions).toHaveLength(1)
  })

  it('dispatches SET_REWARDS from domain rewards', () => {
    const reward = buildReward({ id: 'rwd-9', cost: 200, value: 500 })
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_REWARDS', rewards: [reward] }),
    )
    const state = useLoyaltyStore.getState()
    expect(state.rewards).toHaveLength(1)
    expect(state.rewards[0]?.id).toBe('rwd-9')
  })

  it('dispatches SET_REDEMPTIONS from domain redemptions', () => {
    const r = buildRedemption({ id: 'rdm-9', accountId: 'acc-1', rewardId: 'rwd-1' })
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_REDEMPTIONS', redemptions: [r] }),
    )
    expect(useLoyaltyStore.getState().redemptions).toHaveLength(1)
  })

  it('dispatches SET_ACTIVE_TAB with valid tab', () => {
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_ACTIVE_TAB', tab: 'tiers' }),
    )
    expect(useLoyaltyStore.getState().activeTab).toBe('tiers')
  })

  it('ignores SET_ACTIVE_TAB with invalid tab', () => {
    act(() =>
      useLoyaltyStore
        .getState()
        .dispatch({ type: 'SET_ACTIVE_TAB', tab: 'unknown' as unknown as 'account' }),
    )
    expect(useLoyaltyStore.getState().activeTab).toBe('account')
  })

  it('dispatches SET_SELECTED_REWARD', () => {
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_SELECTED_REWARD', id: 'rwd-99' }),
    )
    expect(useLoyaltyStore.getState().selectedRewardId).toBe('rwd-99')
  })

  it('dispatches SET_SELECTED_REDEMPTION', () => {
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_SELECTED_REDEMPTION', id: 'rdm-99' }),
    )
    expect(useLoyaltyStore.getState().selectedRedemptionId).toBe('rdm-99')
  })

  it('dispatches SET_LOADING', () => {
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_LOADING', loading: true }),
    )
    expect(useLoyaltyStore.getState().isLoading).toBe(true)
  })

  it('dispatches SET_ERROR', () => {
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_ERROR', error: 'oops' }),
    )
    expect(useLoyaltyStore.getState().error).toBe('oops')
  })

  it('dispatches RESET to clear and re-bind customer', () => {
    act(() => useLoyaltyStore.getState().setSelectedReward('rwd-99'))
    act(() => useLoyaltyStore.getState().setError('oops'))
    act(() =>
      useLoyaltyStore.getState().dispatch({
        type: 'RESET',
        customerId: 'cust-2',
      }),
    )
    const state = useLoyaltyStore.getState()
    expect(state.customerId).toBe('cust-2')
    expect(state.selectedRewardId).toBeNull()
    expect(state.error).toBeNull()
    expect(state.account).toBeNull()
  })

  it('reset() helper resets state and binds new customer', () => {
    act(() => useLoyaltyStore.getState().setError('boom'))
    act(() => useLoyaltyStore.getState().reset('cust-3'))
    const state = useLoyaltyStore.getState()
    expect(state.customerId).toBe('cust-3')
    expect(state.error).toBeNull()
  })

  it('SET_ACCOUNT recalculates reward affordability for existing rewards', () => {
    const reward = buildReward({ id: 'rwd-1', cost: 500, value: 1000 })
    act(() => useLoyaltyStore.getState().setRewardsView([toRewardView(reward)]))
    const account = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 100 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account }))
    const state = useLoyaltyStore.getState()
    expect(state.rewards[0]?.affordabilityLabel).toBe('Not enough points')
  })

  it('SET_ACCOUNT marks affordable when balance >= cost', () => {
    const reward = buildReward({ id: 'rwd-1', cost: 200, value: 500 })
    act(() => useLoyaltyStore.getState().setRewardsView([toRewardView(reward)]))
    const account = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 1000 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account }))
    const state = useLoyaltyStore.getState()
    expect(state.rewards[0]?.affordabilityLabel).toBe('Affordable')
  })

  it('SET_ACCOUNT sets reward isLocked based on minTier requirement', () => {
    const reward = buildReward({ id: 'rwd-1', cost: 200, minTier: 'platinum' })
    act(() => useLoyaltyStore.getState().setRewardsView([toRewardView(reward)]))
    const account = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'bronze', pointsBalance: 1000 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account }))
    const state = useLoyaltyStore.getState()
    expect(state.rewards[0]?.isLocked).toBe(true)
  })

  it('SET_ACCOUNT marks reward unlocked when tier meets minTier', () => {
    const reward = buildReward({ id: 'rwd-1', cost: 200, minTier: 'silver' })
    act(() => useLoyaltyStore.getState().setRewardsView([toRewardView(reward)]))
    const account = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'gold', pointsBalance: 1000 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account }))
    const state = useLoyaltyStore.getState()
    expect(state.rewards[0]?.isLocked).toBe(false)
  })

  it('SET_ACCOUNT to null clears account', () => {
    act(() => useLoyaltyStore.getState().setAccountView(SAMPLE_ACCOUNT))
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account: null }))
    expect(useLoyaltyStore.getState().account).toBeNull()
  })

  it('SET_REWARDS uses account tier for affordability when account present', () => {
    const account = buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 500 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_ACCOUNT', account }))
    const reward = buildReward({ id: 'rwd-1', cost: 1000 })
    act(() => useLoyaltyStore.getState().dispatch({ type: 'SET_REWARDS', rewards: [reward] }))
    const state = useLoyaltyStore.getState()
    expect(state.rewards[0]?.affordabilityLabel).toBe('Not enough points')
  })

  it('multiple dispatches apply in order', () => {
    act(() => {
      useLoyaltyStore.getState().dispatch({ type: 'SET_LOADING', loading: true })
      useLoyaltyStore.getState().dispatch({ type: 'SET_ERROR', error: null })
      useLoyaltyStore.getState().dispatch({ type: 'SET_ACTIVE_TAB', tab: 'rewards' })
    })
    const state = useLoyaltyStore.getState()
    expect(state.isLoading).toBe(true)
    expect(state.activeTab).toBe('rewards')
    expect(state.error).toBeNull()
  })

  it('SET_TRANSACTIONS replaces previous transactions', () => {
    act(() => useLoyaltyStore.getState().setTransactionsView([SAMPLE_TRANSACTION]))
    act(() =>
      useLoyaltyStore.getState().dispatch({ type: 'SET_TRANSACTIONS', transactions: [] }),
    )
    expect(useLoyaltyStore.getState().transactions).toEqual([])
  })
})
