import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import type {
  LoyaltyAccount,
  PointsTransaction,
  Reward,
  RewardRedemption,
} from '@/lib/loyalty/loyalty-types'
import type {
  LoyaltyAccountView,
  LoyaltyAction,
  LoyaltyState,
  LoyaltyTab,
  PointsTransactionView,
  RewardRedemptionView,
  RewardView,
} from './loyalty-types'
import {
  toAccountView,
  toRedemptionView,
  toRewardView,
  toTransactionView,
} from './loyalty-helpers'

const TABS: Array<LoyaltyTab> = ['account', 'rewards', 'history', 'redemptions', 'tiers']

interface LoyaltyUiStore extends LoyaltyState {
  setActiveTab: (tab: LoyaltyTab) => void
  setSelectedReward: (id: string | null) => void
  setSelectedRedemption: (id: string | null) => void
  setLoading: (loading: boolean) => void
  setError: (error: string | null) => void
  setAccountView: (view: LoyaltyAccountView | null) => void
  setTransactionsView: (views: PointsTransactionView[]) => void
  setRewardsView: (views: RewardView[]) => void
  setRedemptionsView: (views: RewardRedemptionView[]) => void
  dispatch: (action: LoyaltyAction) => void
  reset: (customerId: string) => void
}

const initialState: LoyaltyState = {
  customerId: '',
  account: null,
  transactions: [],
  rewards: [],
  redemptions: [],
  activeTab: 'account',
  selectedRewardId: null,
  selectedRedemptionId: null,
  isLoading: false,
  error: null,
}

function convertAccount(account: LoyaltyAccount | null): LoyaltyAccountView | null {
  return account ? toAccountView(account) : null
}

function convertTransactions(transactions: PointsTransaction[]): PointsTransactionView[] {
  return transactions.map(toTransactionView)
}

function convertRewards(
  rewards: Reward[],
  currentTier: LoyaltyAccount['tier'] | undefined,
  balance: number | undefined,
): RewardView[] {
  return rewards.map((r) => toRewardView(r, currentTier, balance))
}

function convertRedemptions(redemptions: RewardRedemption[]): RewardRedemptionView[] {
  return redemptions.map(toRedemptionView)
}

export const useLoyaltyStore = create<LoyaltyUiStore>()(
  persist(
    (set) => ({
      ...initialState,
      setActiveTab: (tab) => set({ activeTab: tab }),
      setSelectedReward: (id) => set({ selectedRewardId: id }),
      setSelectedRedemption: (id) => set({ selectedRedemptionId: id }),
      setLoading: (loading) => set({ isLoading: loading }),
      setError: (error) => set({ error }),
      setAccountView: (view) => set({ account: view }),
      setTransactionsView: (views) => set({ transactions: views }),
      setRewardsView: (views) => set({ rewards: views }),
      setRedemptionsView: (views) => set({ redemptions: views }),
      dispatch: (action) =>
        set((state) => {
          switch (action.type) {
            case 'SET_ACCOUNT': {
              const view = convertAccount(action.account)
              const tier = view?.tier
              const balance = view?.pointsBalance
              return {
                ...state,
                account: view,
                rewards: state.rewards.length > 0
                  ? state.rewards.map((r) => toRewardView(
                      {
                        id: r.id,
                        code: r.code,
                        slug: r.slug,
                        name: r.name,
                        description: r.description,
                        type: r.type,
                        cost: r.cost,
                        value: r.value,
                        stock: r.stock,
                        redeemedCount: r.redeemedCount,
                        active: r.active,
                        highlight: r.highlight,
                        createdAt: r.createdAt,
                        updatedAt: r.updatedAt,
                        ...(r.currency !== undefined ? { currency: r.currency } : {}),
                        ...(r.minTier !== undefined ? { minTier: r.minTier } : {}),
                        ...(r.minOrderTotal !== undefined ? { minOrderTotal: r.minOrderTotal } : {}),
                        ...(r.imageUrl !== undefined ? { imageUrl: r.imageUrl } : {}),
                        ...(r.badge !== undefined ? { badge: r.badge } : {}),
                        ...(r.terms !== undefined ? { terms: r.terms } : {}),
                        ...(r.validFrom !== undefined ? { validFrom: r.validFrom } : {}),
                        ...(r.validUntil !== undefined ? { validUntil: r.validUntil } : {}),
                        ...(r.perCustomerLimit !== undefined ? { perCustomerLimit: r.perCustomerLimit } : {}),
                      },
                      tier,
                      balance,
                    ))
                  : state.rewards,
              }
            }
            case 'SET_TRANSACTIONS':
              return { ...state, transactions: convertTransactions(action.transactions) }
            case 'SET_REWARDS': {
              const tier = state.account?.tier
              const balance = state.account?.pointsBalance
              return { ...state, rewards: convertRewards(action.rewards, tier, balance) }
            }
            case 'SET_REDEMPTIONS':
              return { ...state, redemptions: convertRedemptions(action.redemptions) }
            case 'SET_ACTIVE_TAB':
              if (!TABS.includes(action.tab)) return state
              return { ...state, activeTab: action.tab }
            case 'SET_SELECTED_REWARD':
              return { ...state, selectedRewardId: action.id }
            case 'SET_SELECTED_REDEMPTION':
              return { ...state, selectedRedemptionId: action.id }
            case 'SET_LOADING':
              return { ...state, isLoading: action.loading }
            case 'SET_ERROR':
              return { ...state, error: action.error }
            case 'RESET':
              return { ...initialState, customerId: action.customerId }
            default:
              return state
          }
        }),
      reset: (customerId) => set({ ...initialState, customerId }),
    }),
    { name: 'meridian.loyalty.v1' },
  ),
)

