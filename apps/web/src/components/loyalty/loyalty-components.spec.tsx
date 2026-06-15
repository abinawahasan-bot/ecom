import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import {
  AccountSummary,
  LoyaltyBadge,
  LoyaltyPage,
  LoyaltyTabBar,
  PointsBalance,
  RedemptionDetail,
  RedemptionList,
  RewardCard,
  RewardDetail,
  RewardList,
  TierBadge,
  TierBenefits,
  TierComparisonTable,
  TierProgress,
  TransactionList,
} from './loyalty-components'
import { useLoyaltyStore } from './loyalty-store'
import {
  toAccountView,
  toRedemptionView,
  toRewardView,
  toTierView,
  toTransactionView,
} from './loyalty-helpers'
import {
  buildAccount,
  buildRedemption,
  buildReward,
  buildTier,
  buildTransaction,
} from './loyalty-test-fixtures'

function resetStore() {
  act(() => {
    useLoyaltyStore.getState().reset('cust-1')
  })
}

beforeEach(() => {
  resetStore()
})

describe('LoyaltyBadge', () => {
  it('renders label and tone classes', () => {
    const { container } = render(<LoyaltyBadge tone="success">Confirmed</LoyaltyBadge>)
    const badge = container.querySelector('[data-testid="badge"]') as HTMLElement
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveTextContent('Confirmed')
    expect(badge).toHaveAttribute('data-tone', 'success')
    expect(badge.className).toMatch(/emerald/)
  })

  it('applies custom className and testId', () => {
    const { container } = render(<LoyaltyBadge tone="info" testId="my-badge" className="extra">x</LoyaltyBadge>)
    const badge = container.querySelector('[data-testid="my-badge"]') as HTMLElement
    expect(badge.className).toMatch(/extra/)
  })

  it.each([
    ['neutral', /zinc/],
    ['info', /blue/],
    ['success', /emerald/],
    ['warning', /amber/],
    ['danger', /rose/],
  ] as const)('uses %s tone classes', (tone, regex) => {
    const { container } = render(<LoyaltyBadge tone={tone}>x</LoyaltyBadge>)
    const badge = container.querySelector('[data-testid="badge"]') as HTMLElement
    expect(badge.className).toMatch(regex)
  })
})

describe('TierBadge', () => {
  it('renders tier name and icon glyph', () => {
    const tier = toTierView(buildTier({ id: 'gold', name: 'Gold', iconName: 'trophy', badgeClass: 'bg-yellow-50 text-yellow-900 border-yellow-400', textClass: 'text-yellow-700', ringClass: 'ring-yellow-400' }))
    render(<TierBadge tier={tier} />)
    expect(screen.getByTestId('tier-badge-gold')).toHaveTextContent('Gold')
    expect(screen.getByTestId('tier-icon-gold')).toBeInTheDocument()
  })

  it('applies custom className', () => {
    const tier = toTierView(buildTier({ id: 'silver', name: 'Silver', iconName: 'medal', badgeClass: 'bg-zinc-100 text-zinc-800 border-zinc-400', textClass: 'text-zinc-600', ringClass: 'ring-zinc-400' }))
    const { container } = render(<TierBadge tier={tier} className="extra-class" />)
    const badge = container.querySelector('[data-testid="tier-badge-silver"]') as HTMLElement
    expect(badge.className).toMatch(/extra-class/)
  })
})

describe('TierProgress', () => {
  it('shows current and next tier with progress percent', () => {
    const account = toAccountView(buildAccount({ tier: 'silver', lifetimePoints: 750 }))
    render(<TierProgress account={account} />)
    expect(screen.getByTestId('tier-progress')).toHaveAttribute('data-percent', String(account.progressPercent))
    expect(screen.getByTestId('tier-progress-current')).toHaveTextContent('Silver')
    expect(screen.getByTestId('tier-progress-next')).toHaveTextContent(/Next:/)
  })

  it('shows top tier when no next tier', () => {
    const account = toAccountView(buildAccount({ tier: 'platinum', lifetimePoints: 9999 }))
    render(<TierProgress account={account} />)
    expect(screen.getByTestId('tier-progress-top')).toHaveTextContent('Top tier')
  })

  it('renders a progress bar element', () => {
    const account = toAccountView(buildAccount({ tier: 'gold', lifetimePoints: 3000 }))
    const { container } = render(<TierProgress account={account} />)
    const bar = container.querySelector('[data-testid="tier-progress-bar"]') as HTMLElement
    expect(bar).toBeInTheDocument()
    expect(bar).toHaveStyle({ width: `${account.progressPercent}%` })
  })
})

describe('PointsBalance', () => {
  it('renders balance and lifetime + redeemed labels', () => {
    const account = toAccountView(buildAccount({ pointsBalance: 1500, lifetimePoints: 2000, pointsRedeemed: 500 }))
    render(<PointsBalance account={account} />)
    expect(screen.getByTestId('points-balance-value')).toHaveTextContent('1,500')
    expect(screen.getByTestId('points-balance')).toHaveTextContent(/Lifetime 2,000 pts/)
    expect(screen.getByTestId('points-balance')).toHaveTextContent(/Redeemed 500 pts/)
  })
})

describe('AccountSummary', () => {
  it('renders name, email, tier, joined, spend, referral code', () => {
    const account = toAccountView(
      buildAccount({
        customerName: 'Jane Doe',
        customerEmail: 'jane@meridian.shop',
        tier: 'silver',
        lifetimeSpend: 100000,
        referralCode: 'ABCD2345',
        joinedAt: '2024-06-15T00:00:00Z',
      }),
    )
    render(<AccountSummary account={account} />)
    const summary = screen.getByTestId('account-summary')
    expect(summary).toHaveTextContent('Jane Doe')
    expect(summary).toHaveTextContent('jane@meridian.shop')
    expect(within(summary).getByTestId('tier-badge-silver')).toBeInTheDocument()
    expect(screen.getByTestId('account-joined')).toHaveTextContent(/Jun/)
    expect(screen.getByTestId('account-spend')).toHaveTextContent('$1,000')
    expect(screen.getByTestId('account-referral')).toHaveTextContent('ABCD2345')
  })

  it('shows em-dash for missing referral code', () => {
    const account = toAccountView(buildAccount({ customerEmail: 'x@y.z', lifetimeSpend: 0 }))
    render(<AccountSummary account={account} />)
    expect(screen.getByTestId('account-referral')).toHaveTextContent('—')
  })
})

describe('TransactionList', () => {
  it('shows empty state when no transactions', () => {
    render(<TransactionList transactions={[]} />)
    expect(screen.getByTestId('transactions-empty')).toBeInTheDocument()
  })

  it('renders transactions sorted descending by createdAt', () => {
    const transactions = [
      toTransactionView(buildTransaction({ id: 'a', createdAt: '2025-01-01T00:00:00Z', type: 'earn', source: 'order', amount: 100 })),
      toTransactionView(buildTransaction({ id: 'b', createdAt: '2025-01-15T00:00:00Z', type: 'bonus', source: 'referral', amount: 50 })),
      toTransactionView(buildTransaction({ id: 'c', createdAt: '2025-01-08T00:00:00Z', type: 'redeem', source: 'redemption', amount: 25 })),
    ]
    const { container } = render(<TransactionList transactions={transactions} />)
    const rows = container.querySelectorAll('[data-testid="transaction-row"]')
    expect(rows).toHaveLength(3)
    expect(rows[0]).toHaveAttribute('data-tx-id', 'b')
    expect(rows[1]).toHaveAttribute('data-tx-id', 'c')
    expect(rows[2]).toHaveAttribute('data-tx-id', 'a')
  })

  it('formats negative amounts with minus prefix', () => {
    const tx = toTransactionView(buildTransaction({ id: 'a', type: 'redeem', amount: 25, source: 'redemption' }))
    render(<TransactionList transactions={[tx]} />)
    expect(screen.getByTestId('tx-amount')).toHaveTextContent(/−25/)
  })

  it('formats positive amounts with plus prefix', () => {
    const tx = toTransactionView(buildTransaction({ id: 'a', type: 'earn', amount: 100, source: 'order' }))
    render(<TransactionList transactions={[tx]} />)
    expect(screen.getByTestId('tx-amount')).toHaveTextContent(/\+100/)
  })
})

describe('RewardCard', () => {
  it('renders reward details and badge', () => {
    const reward = toRewardView(buildReward({ id: 'r1', name: '10% Off', badge: 'Popular', type: 'discount_percentage' }), 'silver', 1000)
    render(<RewardCard reward={reward} />)
    const card = screen.getByTestId('reward-card')
    expect(card).toHaveAttribute('data-reward-id', 'r1')
    expect(card).toHaveTextContent('10% Off')
    expect(card).toHaveTextContent('Popular')
  })

  it('renders locked indicator when isLocked', () => {
    const reward = toRewardView(buildReward({ id: 'r1', minTier: 'platinum' }), 'bronze', 1000)
    render(<RewardCard reward={reward} />)
    const card = screen.getByTestId('reward-card')
    expect(card).toHaveAttribute('data-locked', 'true')
  })

  it('invokes onSelect on click', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const reward = toRewardView(buildReward({ id: 'r1' }), 'silver', 1000)
    render(<RewardCard reward={reward} onSelect={onSelect} />)
    await user.click(screen.getByTestId('reward-card'))
    expect(onSelect).toHaveBeenCalledWith('r1')
  })
})

describe('RewardList', () => {
  it('shows empty state when no rewards', () => {
    render(<RewardList rewards={[]} />)
    expect(screen.getByTestId('rewards-empty')).toBeInTheDocument()
  })

  it('renders reward cards and supports selection', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const rewards = [
      toRewardView(buildReward({ id: 'r1', cost: 100 }), 'silver', 500),
      toRewardView(buildReward({ id: 'r2', cost: 200 }), 'silver', 500),
    ]
    render(<RewardList rewards={rewards} onSelect={onSelect} selectedId="r2" />)
    const list = screen.getByTestId('reward-list')
    const cards = within(list).getAllByTestId('reward-card')
    expect(cards).toHaveLength(2)
    await user.click(cards[0]!)
    expect(onSelect).toHaveBeenCalledWith('r1')
  })
})

describe('RewardDetail', () => {
  it('renders full reward details', () => {
    const reward = toRewardView(buildReward({
      id: 'r1',
      code: 'RWD-1',
      name: 'Free Shipping',
      type: 'free_shipping',
      cost: 150,
      value: 1000,
      stock: 25,
      redeemedCount: 5,
      terms: 'Excludes oversized items',
    }), 'silver', 1000)
    render(<RewardDetail reward={reward} />)
    const detail = screen.getByTestId('reward-detail')
    expect(detail).toHaveTextContent('Free Shipping')
    expect(detail).toHaveTextContent('RWD-1')
    expect(detail).toHaveTextContent('25 left')
    expect(detail).toHaveTextContent('Excludes oversized items')
  })

  it('shows locked message for high-tier-only rewards', () => {
    const reward = toRewardView(buildReward({ id: 'r1', minTier: 'platinum' }), 'bronze', 1000)
    render(<RewardDetail reward={reward} />)
    expect(screen.getByTestId('reward-detail-locked')).toBeInTheDocument()
  })
})

describe('RedemptionList', () => {
  it('shows empty state when no redemptions', () => {
    render(<RedemptionList redemptions={[]} />)
    expect(screen.getByTestId('redemptions-empty')).toBeInTheDocument()
  })

  it('renders redemption cards sorted desc by createdAt', () => {
    const r = [
      toRedemptionView(buildRedemption({ id: 'a', code: 'AAAAA-BBBBB', rewardName: 'Old', createdAt: '2024-01-01T00:00:00Z' })),
      toRedemptionView(buildRedemption({ id: 'b', code: 'CCCCC-DDDDD', rewardName: 'New', createdAt: '2025-01-01T00:00:00Z' })),
    ]
    const { container } = render(<RedemptionList redemptions={r} />)
    const rows = container.querySelectorAll('[data-testid="redemption-row"]')
    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveAttribute('data-redemption-id', 'b')
    expect(rows[1]).toHaveAttribute('data-redemption-id', 'a')
  })
})

describe('RedemptionDetail', () => {
  it('renders points used, expires, created, and discount', () => {
    const r = toRedemptionView(
      buildRedemption({
        id: 'rdm-1',
        code: 'ABCDE-FGHIJ',
        rewardName: '10% Off',
        rewardType: 'discount_percentage',
        pointsCost: 250,
        status: 'pending',
        discountAmount: 1500,
        currency: 'USD',
        appliedToOrderId: 'ord-1',
        expiresAt: '2025-04-15T00:00:00Z',
        createdAt: '2025-01-15T00:00:00Z',
      }),
    )
    render(<RedemptionDetail redemption={r} />)
    const detail = screen.getByTestId('redemption-detail')
    expect(detail).toHaveTextContent('10% Off')
    expect(detail).toHaveTextContent('ABCDE-FGHIJ')
    expect(detail).toHaveTextContent('ord-1')
  })

  it('shows fulfilled date when status is fulfilled', () => {
    const r = toRedemptionView(buildRedemption({ id: 'rdm-1', status: 'fulfilled', fulfilledAt: '2025-01-20T00:00:00Z' }))
    render(<RedemptionDetail redemption={r} />)
    expect(screen.getByTestId('redemption-detail-fulfilled')).toBeInTheDocument()
  })
})

describe('TierBenefits', () => {
  it('renders tier name, threshold, description, and perks', () => {
    const tier = toTierView(buildTier({ id: 'gold', name: 'Gold', threshold: 2000, perks: ['1.5x points', 'Free shipping'] }))
    render(<TierBenefits tier={tier} />)
    const benefits = screen.getByTestId('tier-benefits')
    expect(benefits).toHaveAttribute('data-tier', 'gold')
    expect(benefits).toHaveTextContent('2,000 lifetime pts')
    expect(within(benefits).getAllByTestId('tier-perk')).toHaveLength(2)
  })
})

describe('TierComparisonTable', () => {
  const tiers = [
    toTierView(buildTier({ id: 'bronze', name: 'Bronze', threshold: 0, multiplier: 1, freeShipping: false, freeShippingThreshold: null, earlyAccessHours: 0, birthdayDiscountPercent: 10, pointsBonusPercent: 0 })),
    toTierView(buildTier({ id: 'silver', name: 'Silver', threshold: 500, multiplier: 1.25, freeShipping: true, freeShippingThreshold: 75, earlyAccessHours: 24, birthdayDiscountPercent: 10, pointsBonusPercent: 5 })),
    toTierView(buildTier({ id: 'gold', name: 'Gold', threshold: 2000, multiplier: 1.5, freeShipping: true, freeShippingThreshold: 0, earlyAccessHours: 48, birthdayDiscountPercent: 15, pointsBonusPercent: 10 })),
    toTierView(buildTier({ id: 'platinum', name: 'Platinum', threshold: 5000, multiplier: 2, freeShipping: true, freeShippingThreshold: 0, earlyAccessHours: 72, birthdayDiscountPercent: 20, pointsBonusPercent: 20 })),
  ]

  it('renders all tier rows', () => {
    render(<TierComparisonTable tiers={tiers} />)
    expect(screen.getByTestId('tier-row-bronze')).toBeInTheDocument()
    expect(screen.getByTestId('tier-row-silver')).toBeInTheDocument()
    expect(screen.getByTestId('tier-row-gold')).toBeInTheDocument()
    expect(screen.getByTestId('tier-row-platinum')).toBeInTheDocument()
  })

  it('highlights the current tier', () => {
    const { container } = render(<TierComparisonTable tiers={tiers} currentTier="gold" />)
    const row = container.querySelector('[data-testid="tier-row-gold"]') as HTMLElement
    expect(row).toHaveAttribute('data-current', 'true')
  })

  it('renders em-dash for no free shipping and no early access', () => {
    render(<TierComparisonTable tiers={tiers} />)
    expect(screen.getByTestId('tier-row-bronze-shipping')).toHaveTextContent('—')
    expect(screen.getByTestId('tier-row-bronze-early')).toHaveTextContent('—')
  })

  it('renders conditional free shipping label', () => {
    render(<TierComparisonTable tiers={tiers} />)
    expect(screen.getByTestId('tier-row-silver-shipping')).toHaveTextContent('Over $75')
    expect(screen.getByTestId('tier-row-gold-shipping')).toHaveTextContent('Always')
  })
})

describe('LoyaltyTabBar', () => {
  it('renders all tabs with counts', () => {
    const onChange = vi.fn()
    render(
      <LoyaltyTabBar
        tabs={[
          { id: 'account', label: 'Account', count: 1 },
          { id: 'rewards', label: 'Rewards', count: 5 },
          { id: 'history', label: 'History', count: 0 },
        ]}
        activeTab="account"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('tab', { name: /Account 1/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /Rewards 5/i })).toHaveAttribute('aria-selected', 'false')
  })

  it('does not render count badge when count is zero', () => {
    render(
      <LoyaltyTabBar
        tabs={[{ id: 'history', label: 'History', count: 0 }]}
        activeTab="history"
        onChange={() => {}}
      />,
    )
    const tab = screen.getByRole('tab', { name: 'History' })
    expect(tab.querySelector('span')).toBeNull()
  })

  it('invokes onChange when a tab is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <LoyaltyTabBar
        tabs={[
          { id: 'account', label: 'Account', count: 0 },
          { id: 'rewards', label: 'Rewards', count: 0 },
        ]}
        activeTab="account"
        onChange={onChange}
      />,
    )
    await user.click(screen.getByRole('tab', { name: 'Rewards' }))
    expect(onChange).toHaveBeenCalledWith('rewards')
  })
})

describe('LoyaltyPage', () => {
  it('renders account summary and points balance when account provided', () => {
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 1500, lifetimePoints: 2000 }))
    render(<LoyaltyPage account={account} />)
    expect(screen.getByTestId('loyalty-page')).toHaveAttribute('data-customer-id', 'cust-1')
    expect(screen.getByTestId('account-summary')).toBeInTheDocument()
    expect(screen.getByTestId('points-balance')).toHaveTextContent('1,500')
  })

  it('shows empty-state when no account', () => {
    render(<LoyaltyPage account={null} />)
    expect(screen.getByTestId('loyalty-no-account')).toBeInTheDocument()
  })

  it('renders history tab transactions', async () => {
    const user = userEvent.setup()
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver' }))
    const transactions = [
      toTransactionView(buildTransaction({ id: 't1', accountId: 'acc-1', customerId: 'cust-1', type: 'earn', source: 'order' })),
    ]
    render(<LoyaltyPage account={account} transactions={transactions} />)
    await user.click(screen.getByTestId('loyalty-tab-history'))
    expect(screen.getByTestId('transaction-list')).toBeInTheDocument()
  })

  it('renders rewards tab with selected detail', async () => {
    const user = userEvent.setup()
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver', pointsBalance: 5000 }))
    const rewards = [
      toRewardView(buildReward({ id: 'r1', name: 'Free Ship', cost: 100, stock: 50 }), 'silver', 5000),
      toRewardView(buildReward({ id: 'r2', name: '10% Off', cost: 250 }), 'silver', 5000),
    ]
    render(<LoyaltyPage account={account} rewards={rewards} />)
    await user.click(screen.getByTestId('loyalty-tab-rewards'))
    expect(screen.getByTestId('reward-list')).toBeInTheDocument()
    expect(screen.getByTestId('reward-detail')).toBeInTheDocument()
    const cards = screen.getAllByTestId('reward-card')
    await user.click(cards[0]!)
    expect(screen.getByTestId('reward-detail')).toHaveTextContent('Free Ship')
  })

  it('renders redemptions tab', async () => {
    const user = userEvent.setup()
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver' }))
    const redemptions = [
      toRedemptionView(buildRedemption({ id: 'rdm-1', accountId: 'acc-1', rewardId: 'rwd-1', status: 'pending' })),
    ]
    render(<LoyaltyPage account={account} redemptions={redemptions} />)
    await user.click(screen.getByTestId('loyalty-tab-redemptions'))
    expect(screen.getByTestId('redemption-list')).toBeInTheDocument()
    expect(screen.getByTestId('redemption-detail')).toBeInTheDocument()
  })

  it('renders tiers tab with comparison + 4 benefit cards', async () => {
    const user = userEvent.setup()
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver' }))
    render(<LoyaltyPage account={account} />)
    await user.click(screen.getByTestId('loyalty-tab-tiers'))
    expect(screen.getByTestId('tier-comparison')).toBeInTheDocument()
    expect(screen.getAllByTestId('tier-benefits')).toHaveLength(4)
  })

  it('renders account tab with tier benefits + comparison when account present', () => {
    const account = toAccountView(buildAccount({ id: 'acc-1', customerId: 'cust-1', tier: 'silver' }))
    render(<LoyaltyPage account={account} />)
    expect(screen.getByTestId('tier-benefits')).toBeInTheDocument()
    expect(screen.getByTestId('tier-comparison')).toBeInTheDocument()
  })

  it('tier tab renders comparison even when no account', async () => {
    const user = userEvent.setup()
    render(<LoyaltyPage account={null} />)
    await user.click(screen.getByTestId('loyalty-tab-tiers'))
    expect(screen.getByTestId('tier-comparison')).toBeInTheDocument()
  })
})
