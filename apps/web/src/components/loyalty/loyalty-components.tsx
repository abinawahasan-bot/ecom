'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { getAllTierDefinitions } from '@/lib/loyalty/loyalty-config'
import { formatDate, formatDateTime } from '@/lib/loyalty/loyalty-helpers'
import { toTierView } from './loyalty-helpers'
import { useLoyaltyStore } from './loyalty-store'
import type {
  LoyaltyAccountView,
  LoyaltyTab,
  LoyaltyTabConfig,
  PointsTransactionView,
  RewardRedemptionView,
  RewardView,
  TierView,
  Tone,
} from './loyalty-types'
import { SAMPLE_CURRENCY, SAMPLE_TIERS } from './loyalty-sample-data'

const TONE_CLASSES: Record<Tone, string> = {
  neutral: 'bg-zinc-100 text-zinc-800 border-zinc-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-800 border-rose-200',
}

const TIER_ICON_GLYPH: Record<TierView['iconName'], string> = {
  award: '\u2605',
  medal: '\u25C6',
  trophy: '\u2606',
  crown: '\u2660',
}

export function LoyaltyBadge({ tone, children, testId, className }: { tone: Tone; children: React.ReactNode; testId?: string; className?: string }): React.JSX.Element {
  return (
    <span data-testid={testId ?? 'badge'} data-tone={tone} className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', TONE_CLASSES[tone], className)}>
      {children}
    </span>
  )
}

export function TierBadge({ tier, className }: { tier: TierView; className?: string }): React.JSX.Element {
  return (
    <span data-testid={`tier-badge-${tier.id}`} data-tier={tier.id} className={cn('inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold', tier.badgeClass, className)}>
      <span aria-hidden="true" data-testid={`tier-icon-${tier.id}`}>{TIER_ICON_GLYPH[tier.iconName]}</span>
      <span data-testid={`tier-name-${tier.id}`}>{tier.name}</span>
    </span>
  )
}

export function TierProgress({ account, className }: { account: LoyaltyAccountView; className?: string }): React.JSX.Element {
  const pct = account.progressPercent
  return (
    <div data-testid="tier-progress" data-percent={pct} className={cn('space-y-2', className)}>
      <div className="flex items-center justify-between text-xs text-zinc-600">
        <span data-testid="tier-progress-current">{account.tierName}</span>
        {account.nextTier ? (
          <span data-testid="tier-progress-next">Next: {account.nextTier.name} in {account.pointsToNextTier.toLocaleString('en-US')} pts</span>
        ) : (
          <span data-testid="tier-progress-top" className="font-semibold text-amber-700">Top tier</span>
        )}
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-zinc-200" role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
        <div data-testid="tier-progress-bar" className={cn('h-full rounded-full transition-all', account.tierView.badgeClass.replace('border-', 'bg-').split(' ')[0])} style={{ width: `${pct}%` }} />
      </div>
      <p className="text-xs text-zinc-500" data-testid="tier-progress-percent">{pct}% toward next tier</p>
    </div>
  )
}

export function PointsBalance({ account, className }: { account: LoyaltyAccountView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="points-balance" className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <p className="text-xs uppercase text-zinc-500">Available points</p>
      <p className="mt-1 text-3xl font-semibold text-zinc-900" data-testid="points-balance-value">{account.pointsBalanceLabel}</p>
      <p className="mt-1 text-xs text-zinc-500">Lifetime {account.lifetimePointsLabel} pts · Redeemed {account.pointsRedeemedLabel} pts</p>
    </div>
  )
}

export function AccountSummary({ account, className }: { account: LoyaltyAccountView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="account-summary" data-account-id={account.id} className={cn('space-y-4 rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900" data-testid="account-name">{account.customerName ?? account.customerEmail}</h2>
          <p className="text-sm text-zinc-500" data-testid="account-email">{account.customerEmail}</p>
        </div>
        <TierBadge tier={account.tierView} />
      </div>
      <p className="text-sm text-zinc-700" data-testid="account-tier-description">{account.tierView.description}</p>
      <TierProgress account={account} />
      <dl className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Joined</dt>
          <dd className="text-zinc-900" data-testid="account-joined">{formatDate(account.joinedAt)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Last activity</dt>
          <dd className="text-zinc-900" data-testid="account-last-activity">{formatDate(account.lastActivityAt)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Lifetime spend</dt>
          <dd className="text-zinc-900" data-testid="account-spend">{account.lifetimeSpendLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Referral</dt>
          <dd className="font-mono text-zinc-900" data-testid="account-referral">{account.referralCode ?? '—'}</dd>
        </div>
      </dl>
    </div>
  )
}

export function TransactionList({ transactions, className }: { transactions: PointsTransactionView[]; className?: string }): React.JSX.Element {
  if (transactions.length === 0) {
    return <p data-testid="transactions-empty" className={cn('text-sm text-zinc-500', className)}>No points activity yet.</p>
  }
  const sorted = [...transactions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <ol data-testid="transaction-list" className={cn('space-y-2', className)}>
      {sorted.map((tx) => (
        <li key={tx.id} data-testid="transaction-row" data-tx-id={tx.id} className="flex items-center justify-between rounded-lg border border-zinc-200 bg-white p-3 text-sm">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <LoyaltyBadge tone={tx.typeTone} testId={`tx-type-${tx.id}`}>{tx.typeLabel}</LoyaltyBadge>
              <span className="font-medium text-zinc-900" data-testid="tx-source">{tx.sourceLabel}</span>
            </div>
            <p className="mt-1 text-xs text-zinc-500" data-testid="tx-description">{tx.description}</p>
            <p className="text-xs text-zinc-400" data-testid="tx-date">{formatDateTime(tx.createdAt)}</p>
          </div>
          <div className="ml-3 text-right">
            <p className={cn('text-base font-semibold', tx.typeSign === 1 ? 'text-emerald-700' : 'text-rose-700')} data-testid="tx-amount">
              {tx.typeSign === 1 ? '+' : '\u2212'}{tx.amountLabel}
            </p>
            <p className="text-xs text-zinc-500" data-testid="tx-balance-after">Balance: {tx.balanceAfterLabel}</p>
          </div>
        </li>
      ))}
    </ol>
  )
}

export function RewardCard({ reward, onSelect, selected, className }: { reward: RewardView; onSelect?: (id: string) => void; selected?: boolean; className?: string }): React.JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onSelect?.(reward.id)}
      data-testid="reward-card"
      data-reward-id={reward.id}
      data-locked={reward.isLocked || undefined}
      className={cn(
        'w-full rounded-lg border bg-white p-4 text-left transition-shadow',
        selected ? 'border-blue-500 ring-2 ring-blue-100' : 'border-zinc-200 hover:shadow-sm',
        !reward.available && 'opacity-60',
        className,
      )}
    >
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <p className="text-xs uppercase text-zinc-500" data-testid="reward-type">{reward.typeLabel}</p>
          <h3 className="text-base font-semibold text-zinc-900" data-testid="reward-name">{reward.name}</h3>
        </div>
        {reward.badge ? <LoyaltyBadge tone="warning" testId={`reward-badge-${reward.id}`}>{reward.badge}</LoyaltyBadge> : null}
      </div>
      <p className="mt-2 text-sm text-zinc-600" data-testid="reward-description">{reward.description}</p>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-500">
        <span data-testid="reward-cost"><span className="font-semibold text-zinc-900">{reward.costLabel}</span></span>
        <span data-testid="reward-value">{reward.valueLabel}</span>
        <span data-testid="reward-stock">{reward.stockLabel}</span>
      </div>
      {reward.minTierName ? (
        <p className="mt-2 text-xs text-amber-700" data-testid="reward-tier-requirement">Requires {reward.minTierName} tier</p>
      ) : null}
    </button>
  )
}

export function RewardList({ rewards, onSelect, selectedId, className }: { rewards: RewardView[]; onSelect?: (id: string) => void; selectedId?: string | null; className?: string }): React.JSX.Element {
  if (rewards.length === 0) {
    return <p data-testid="rewards-empty" className={cn('text-sm text-zinc-500', className)}>No rewards available right now.</p>
  }
  return (
    <div data-testid="reward-list" className={cn('grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3', className)}>
      {rewards.map((reward) => (
        <RewardCard key={reward.id} reward={reward} {...(onSelect !== undefined ? { onSelect } : {})} selected={selectedId === reward.id} />
      ))}
    </div>
  )
}

export function RewardDetail({ reward, className }: { reward: RewardView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="reward-detail" data-reward-id={reward.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs uppercase text-zinc-500" data-testid="reward-detail-type">{reward.typeLabel}</p>
          <h3 className="text-lg font-semibold text-zinc-900" data-testid="reward-detail-name">{reward.name}</h3>
          <p className="font-mono text-sm text-zinc-500" data-testid="reward-detail-code">{reward.code}</p>
        </div>
        {reward.badge ? <LoyaltyBadge tone="warning" testId="reward-detail-badge">{reward.badge}</LoyaltyBadge> : null}
      </div>
      <p className="mt-3 text-sm text-zinc-700" data-testid="reward-detail-description">{reward.description}</p>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Cost</dt>
          <dd className="text-zinc-900" data-testid="reward-detail-cost">{reward.costLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Value</dt>
          <dd className="text-zinc-900" data-testid="reward-detail-value">{reward.valueLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Stock</dt>
          <dd className="text-zinc-900" data-testid="reward-detail-stock">{reward.stockLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Redeemed</dt>
          <dd className="text-zinc-900" data-testid="reward-detail-redeemed">{reward.redeemedCount}</dd>
        </div>
        {reward.minTierName ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Min tier</dt>
            <dd className="text-zinc-900" data-testid="reward-detail-min-tier">{reward.minTierName}</dd>
          </div>
        ) : null}
        {reward.validFrom ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Valid from</dt>
            <dd className="text-zinc-900" data-testid="reward-detail-valid-from">{formatDate(reward.validFrom)}</dd>
          </div>
        ) : null}
        {reward.validUntil ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Valid until</dt>
            <dd className="text-zinc-900" data-testid="reward-detail-valid-until">{formatDate(reward.validUntil)}</dd>
          </div>
        ) : null}
      </dl>
      {reward.terms ? (
        <p className="mt-3 text-xs text-zinc-500" data-testid="reward-detail-terms">{reward.terms}</p>
      ) : null}
      {reward.isLocked ? (
        <p className="mt-3 rounded-md bg-amber-50 px-3 py-2 text-xs text-amber-800" data-testid="reward-detail-locked">Locked — upgrade your tier to unlock this reward.</p>
      ) : null}
    </div>
  )
}

export function RedemptionList({ redemptions, onSelect, selectedId, className }: { redemptions: RewardRedemptionView[]; onSelect?: (id: string) => void; selectedId?: string | null; className?: string }): React.JSX.Element {
  if (redemptions.length === 0) {
    return <p data-testid="redemptions-empty" className={cn('text-sm text-zinc-500', className)}>No redemptions yet — redeem a reward to get started.</p>
  }
  const sorted = [...redemptions].sort((a, b) => b.createdAt.localeCompare(a.createdAt))
  return (
    <div data-testid="redemption-list" className={cn('space-y-3', className)}>
      {sorted.map((r) => (
        <button
          type="button"
          key={r.id}
          onClick={() => onSelect?.(r.id)}
          data-testid="redemption-row"
          data-redemption-id={r.id}
          className={cn('w-full rounded-lg border bg-white p-4 text-left', selectedId === r.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-zinc-200 hover:shadow-sm')}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-zinc-900" data-testid="redemption-code">{r.code}</span>
            <LoyaltyBadge tone={r.statusTone} testId={`redemption-status-${r.id}`}>{r.statusLabel}</LoyaltyBadge>
          </div>
          <p className="mt-1 text-sm text-zinc-700" data-testid="redemption-reward-name">{r.rewardName}</p>
          <p className="text-xs text-zinc-500" data-testid="redemption-cost">{r.pointsCostLabel} pts · Created {formatDate(r.createdAt)}</p>
        </button>
      ))}
    </div>
  )
}

export function RedemptionDetail({ redemption, className }: { redemption: RewardRedemptionView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="redemption-detail" data-redemption-id={redemption.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900" data-testid="redemption-detail-reward">{redemption.rewardName}</h3>
          <p className="font-mono text-sm text-zinc-500" data-testid="redemption-detail-code">{redemption.code}</p>
        </div>
        <LoyaltyBadge tone={redemption.statusTone} testId="redemption-detail-status">{redemption.statusLabel}</LoyaltyBadge>
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2 md:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Type</dt>
          <dd className="text-zinc-900" data-testid="redemption-detail-type">{redemption.rewardTypeLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Points used</dt>
          <dd className="text-zinc-900" data-testid="redemption-detail-points">{redemption.pointsCostLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Expires</dt>
          <dd className="text-zinc-900" data-testid="redemption-detail-expires">{formatDate(redemption.expiresAt)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Created</dt>
          <dd className="text-zinc-900" data-testid="redemption-detail-created">{formatDate(redemption.createdAt)}</dd>
        </div>
        {redemption.discountAmount !== undefined && redemption.currency ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Discount</dt>
            <dd className="text-zinc-900" data-testid="redemption-detail-discount">{(redemption.discountAmount / 100).toLocaleString('en-US', { style: 'currency', currency: redemption.currency })}</dd>
          </div>
        ) : null}
        {redemption.appliedToOrderId ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Applied to order</dt>
            <dd className="font-mono text-zinc-900" data-testid="redemption-detail-applied-order">{redemption.appliedToOrderId}</dd>
          </div>
        ) : null}
        {redemption.fulfilledAt ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Fulfilled</dt>
            <dd className="text-zinc-900" data-testid="redemption-detail-fulfilled">{formatDate(redemption.fulfilledAt)}</dd>
          </div>
        ) : null}
        {redemption.cancelledAt ? (
          <div>
            <dt className="text-xs uppercase text-zinc-500">Cancelled</dt>
            <dd className="text-zinc-900" data-testid="redemption-detail-cancelled">{formatDate(redemption.cancelledAt)}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  )
}

export function TierBenefits({ tier, className }: { tier: TierView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="tier-benefits" data-tier={tier.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex items-center gap-2">
        <TierBadge tier={tier} />
        <span className="text-sm text-zinc-500" data-testid="tier-benefits-threshold">{tier.threshold.toLocaleString('en-US')} lifetime pts</span>
      </div>
      <p className="mt-2 text-sm text-zinc-700" data-testid="tier-benefits-description">{tier.description}</p>
      <ul className="mt-3 space-y-1 text-sm text-zinc-700" data-testid="tier-benefits-list">
        {tier.perks.map((perk, i) => (
          <li key={i} className="flex items-start gap-2" data-testid="tier-perk">
            <span className="mt-1 h-1.5 w-1.5 rounded-full bg-emerald-500" />
            <span>{perk}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function TierComparisonTable({ tiers, currentTier, className }: { tiers: TierView[]; currentTier?: LoyaltyAccountView['tier']; className?: string }): React.JSX.Element {
  return (
    <div data-testid="tier-comparison" className={cn('overflow-x-auto rounded-lg border border-zinc-200 bg-white shadow-sm', className)}>
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-zinc-200 bg-zinc-50 text-xs uppercase text-zinc-500">
            <th className="px-3 py-2">Tier</th>
            <th className="px-3 py-2">Threshold</th>
            <th className="px-3 py-2">Multiplier</th>
            <th className="px-3 py-2">Free shipping</th>
            <th className="px-3 py-2">Early access</th>
            <th className="px-3 py-2">Birthday</th>
            <th className="px-3 py-2">Bonus</th>
          </tr>
        </thead>
        <tbody>
          {tiers.map((t) => (
            <tr key={t.id} data-testid={`tier-row-${t.id}`} data-current={t.id === currentTier || undefined} className={cn('border-b border-zinc-100', t.id === currentTier && 'bg-amber-50')}>
              <td className="px-3 py-2"><TierBadge tier={t} /></td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-threshold`}>{t.threshold.toLocaleString('en-US')} pts</td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-multiplier`}>{t.multiplier}x</td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-shipping`}>{t.freeShipping ? (t.freeShippingThreshold ? `Over $${t.freeShippingThreshold}` : 'Always') : '\u2014'}</td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-early`}>{t.earlyAccessHours > 0 ? `${t.earlyAccessHours}h` : '\u2014'}</td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-birthday`}>{t.birthdayDiscountPercent}%</td>
              <td className="px-3 py-2 text-zinc-900" data-testid={`tier-row-${t.id}-bonus`}>{t.pointsBonusPercent}%</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export function LoyaltyTabBar({ tabs, activeTab, onChange }: { tabs: LoyaltyTabConfig[]; activeTab: LoyaltyTab; onChange: (id: LoyaltyTab) => void }): React.JSX.Element {
  return (
    <div role="tablist" aria-label="Loyalty tabs" className="flex flex-wrap gap-2 border-b border-zinc-200">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === activeTab}
          data-testid={`loyalty-tab-${tab.id}`}
          onClick={() => onChange(tab.id)}
          className={cn('flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors', tab.id === activeTab ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-900')}
        >
          {tab.label}
          {tab.count > 0 ? <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700" data-testid={`loyalty-tab-count-${tab.id}`}>{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function LoyaltyPage({
  account,
  transactions,
  rewards,
  redemptions,
  className,
}: {
  account: LoyaltyAccountView | null
  transactions?: PointsTransactionView[]
  rewards?: RewardView[]
  redemptions?: RewardRedemptionView[]
  className?: string
}): React.JSX.Element {
  const activeTab = useLoyaltyStore((s) => s.activeTab)
  const setActiveTab = useLoyaltyStore((s) => s.setActiveTab)
  const selectedRewardId = useLoyaltyStore((s) => s.selectedRewardId)
  const setSelectedReward = useLoyaltyStore((s) => s.setSelectedReward)
  const selectedRedemptionId = useLoyaltyStore((s) => s.selectedRedemptionId)
  const setSelectedRedemption = useLoyaltyStore((s) => s.setSelectedRedemption)

  const txList = transactions ?? []
  const rewardList = rewards ?? []
  const redemptionList = redemptions ?? []

  const tabs: LoyaltyTabConfig[] = [
    { id: 'account', label: 'Account', count: account ? 1 : 0 },
    { id: 'rewards', label: 'Rewards', count: rewardList.length },
    { id: 'history', label: 'History', count: txList.length },
    { id: 'redemptions', label: 'Redemptions', count: redemptionList.length },
    { id: 'tiers', label: 'Tiers', count: 4 },
  ]

  const tierViews: TierView[] = (SAMPLE_TIERS.length > 0 ? SAMPLE_TIERS : getAllTierDefinitions()).map((t) => toTierView(t))

  return (
    <div data-testid="loyalty-page" data-customer-id={account?.customerId ?? ''} className={cn('mx-auto max-w-6xl space-y-6 p-4 md:p-8', className)}>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight" data-testid="loyalty-page-title">MERIDIAN Rewards</h1>
        <p className="text-sm text-zinc-500" data-testid="loyalty-page-subtitle">Earn points on every order. Unlock perks as you grow.</p>
      </header>
      {account ? (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="md:col-span-2"><AccountSummary account={account} /></div>
          <PointsBalance account={account} />
        </div>
      ) : (
        <p data-testid="loyalty-no-account" className="text-sm text-zinc-500">No loyalty account yet. Place an order to enroll automatically.</p>
      )}
      <LoyaltyTabBar tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      {activeTab === 'account' && account ? (
        <div className="grid gap-4 md:grid-cols-2">
          <TierBenefits tier={account.tierView} />
          <TierComparisonTable tiers={tierViews} currentTier={account.tier} />
        </div>
      ) : null}
      {activeTab === 'rewards' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <RewardList rewards={rewardList} onSelect={setSelectedReward} selectedId={selectedRewardId} />
          {selectedRewardId ? (
            <RewardDetail reward={rewardList.find((r) => r.id === selectedRewardId) ?? rewardList[0]!} />
          ) : (rewardList[0] ? <RewardDetail reward={rewardList[0]} /> : null)}
        </div>
      ) : null}
      {activeTab === 'history' ? <TransactionList transactions={txList} /> : null}
      {activeTab === 'redemptions' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <RedemptionList redemptions={redemptionList} onSelect={setSelectedRedemption} selectedId={selectedRedemptionId} />
          {selectedRedemptionId ? (
            <RedemptionDetail redemption={redemptionList.find((r) => r.id === selectedRedemptionId) ?? redemptionList[0]!} />
          ) : (redemptionList[0] ? <RedemptionDetail redemption={redemptionList[0]} /> : null)}
        </div>
      ) : null}
      {activeTab === 'tiers' ? (
        <div className="space-y-4">
          {account?.tier ? <TierComparisonTable tiers={tierViews} currentTier={account.tier} /> : <TierComparisonTable tiers={tierViews} />}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {tierViews.map((t) => <TierBenefits key={t.id} tier={t} />)}
          </div>
        </div>
      ) : null}
      <p className="sr-only" data-testid="sample-currency">{SAMPLE_CURRENCY}</p>
    </div>
  )
}
