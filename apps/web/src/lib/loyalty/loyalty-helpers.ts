import type {
  Currency,
  LoyaltySource,
  LoyaltyTransactionType,
  LoyaltyTier,
  RewardRedemption,
  RewardType,
} from './loyalty-types'

const ALPHANUMERIC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

export function generateReferralCode(length: number = 8): string {
  let code = ''
  for (let i = 0; i < length; i++) {
    code += ALPHANUMERIC[Math.floor(Math.random() * ALPHANUMERIC.length)]
  }
  return code
}

export function generateRedemptionCode(length: number = 10): string {
  const part1 = ALPHANUMERIC.slice(0, 16)
  let code = ''
  for (let i = 0; i < length; i++) {
    code += part1[Math.floor(Math.random() * part1.length)]
  }
  return code.match(/.{1,5}/g)?.join('-') ?? code
}

export function addMonths(iso: string, months: number): string {
  const date = new Date(iso)
  date.setMonth(date.getMonth() + months)
  return date.toISOString()
}

export function addDays(iso: string, days: number): string {
  const date = new Date(iso)
  date.setDate(date.getDate() + days)
  return date.toISOString()
}

export function daysBetween(fromIso: string, toIso: string): number {
  const from = new Date(fromIso).getTime()
  const to = new Date(toIso).getTime()
  return Math.floor((to - from) / (1000 * 60 * 60 * 24))
}

export function isExpired(iso: string | undefined, nowIso: string): boolean {
  if (!iso) return false
  return new Date(iso).getTime() <= new Date(nowIso).getTime()
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function isValidCurrency(currency: string): currency is Currency {
  return ['USD', 'EUR', 'GBP', 'JPY', 'IDR', 'AUD', 'CAD', 'SGD'].includes(currency)
}

export function formatPoints(points: number): string {
  return new Intl.NumberFormat('en-US').format(Math.max(0, Math.floor(points)))
}

export function formatCurrencyAmount(amount: number, currency: Currency): string {
  const isZeroDecimal = currency === 'JPY' || currency === 'IDR'
  const value = isZeroDecimal ? amount : amount / 100
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    minimumFractionDigits: isZeroDecimal ? 0 : 2,
    maximumFractionDigits: isZeroDecimal ? 0 : 2,
  }).format(value)
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return '—'
  return date.toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export function pointsFromSpend(spendCents: number, multiplier: number, baseRate: number): number {
  const dollars = spendCents / 100
  return Math.floor(dollars * baseRate * multiplier)
}

export function tierRank(tier: LoyaltyTier): number {
  return { bronze: 1, silver: 2, gold: 3, platinum: 4 }[tier]
}

export function tierName(tier: LoyaltyTier): string {
  return { bronze: 'Bronze', silver: 'Silver', gold: 'Gold', platinum: 'Platinum' }[tier]
}

export function rewardTypeLabel(type: RewardType): string {
  return {
    discount_percentage: 'Discount',
    discount_fixed: 'Discount',
    free_shipping: 'Free Shipping',
    free_product: 'Free Product',
    gift_card: 'Gift Card',
    early_access: 'Early Access',
    experience: 'Experience',
    donation: 'Donation',
    shipping_upgrade: 'Shipping Upgrade',
    wrapping: 'Gift Wrapping',
  }[type]
}

export function transactionTypeLabel(type: LoyaltyTransactionType): string {
  return {
    earn: 'Earned',
    redeem: 'Redeemed',
    adjust: 'Adjusted',
    expire: 'Expired',
    refund: 'Refunded',
    bonus: 'Bonus',
  }[type]
}

export function transactionTypeTone(type: LoyaltyTransactionType): 'success' | 'info' | 'warning' | 'neutral' | 'danger' {
  const tone: 'success' | 'info' | 'warning' | 'neutral' | 'danger' =
    type === 'earn' || type === 'bonus' || type === 'refund'
      ? 'success'
      : type === 'redeem'
        ? 'info'
        : type === 'expire'
          ? 'warning'
          : 'neutral'
  return tone
}

export function transactionTypeSign(type: LoyaltyTransactionType): 1 | -1 {
  if (type === 'redeem' || type === 'expire') return -1
  return 1
}

export function sourceLabel(source: LoyaltySource): string {
  return {
    order: 'Order',
    review: 'Product Review',
    signup: 'Welcome Bonus',
    birthday: 'Birthday Bonus',
    referral: 'Referral',
    social_share: 'Social Share',
    admin_adjustment: 'Admin Adjustment',
    redemption: 'Reward Redemption',
    expiry: 'Points Expiry',
    tier_bonus: 'Tier Bonus',
    refund: 'Refund',
    campaign: 'Campaign',
    survey: 'Survey',
    support_adjustment: 'Support Adjustment',
  }[source]
}

export function redemptionStatusLabel(status: RewardRedemption['status']): string {
  return {
    pending: 'Pending',
    fulfilled: 'Fulfilled',
    expired: 'Expired',
    cancelled: 'Cancelled',
  }[status]
}

export function redemptionStatusTone(status: RewardRedemption['status']): 'neutral' | 'info' | 'success' | 'warning' | 'danger' {
  const tones: Record<RewardRedemption['status'], 'neutral' | 'info' | 'success' | 'warning' | 'danger'> = {
    pending: 'info',
    fulfilled: 'success',
    expired: 'warning',
    cancelled: 'danger',
  }
  return tones[status]
}

export function isRedemptionTerminal(status: RewardRedemption['status']): boolean {
  return status === 'fulfilled' || status === 'expired' || status === 'cancelled'
}

export function tierMeetsRequirement(currentTier: LoyaltyTier, requiredTier: LoyaltyTier | undefined): boolean {
  if (!requiredTier) return true
  return tierRank(currentTier) >= tierRank(requiredTier)
}
