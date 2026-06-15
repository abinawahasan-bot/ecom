import type { Currency, PaymentStatus, Refund } from '@/lib/payments/payment-types'

const ZERO_DECIMAL_CURRENCIES: ReadonlySet<Currency> = new Set(['JPY', 'IDR'])

export function formatPaymentAmount(amount: number, currency: Currency, locale: string = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2,
    maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2,
  }).format(amount)
}

export function formatPaymentStatus(status: PaymentStatus): { label: string; tone: 'success' | 'warning' | 'error' | 'info' | 'neutral' } {
  switch (status) {
    case 'requires_payment_method':
      return { label: 'Awaiting payment method', tone: 'info' }
    case 'requires_confirmation':
      return { label: 'Awaiting confirmation', tone: 'info' }
    case 'requires_action':
      return { label: 'Action required', tone: 'warning' }
    case 'processing':
      return { label: 'Processing', tone: 'info' }
    case 'succeeded':
      return { label: 'Succeeded', tone: 'success' }
    case 'failed':
      return { label: 'Failed', tone: 'error' }
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' }
    case 'expired':
      return { label: 'Expired', tone: 'error' }
    case 'refunded':
      return { label: 'Refunded', tone: 'neutral' }
    case 'partially_refunded':
      return { label: 'Partially refunded', tone: 'warning' }
    default:
      return { label: 'Unknown', tone: 'neutral' }
  }
}

export function formatRefundStatus(status: Refund['status']): { label: string; tone: 'success' | 'warning' | 'error' | 'info' | 'neutral' } {
  switch (status) {
    case 'pending':
      return { label: 'Pending', tone: 'info' }
    case 'succeeded':
      return { label: 'Succeeded', tone: 'success' }
    case 'failed':
      return { label: 'Failed', tone: 'error' }
    case 'cancelled':
      return { label: 'Cancelled', tone: 'neutral' }
    case 'requires_action':
      return { label: 'Action required', tone: 'warning' }
    default:
      return { label: 'Unknown', tone: 'neutral' }
  }
}

export function formatRefundReason(reason: Refund['reason']): string {
  switch (reason) {
    case 'duplicate':
      return 'Duplicate charge'
    case 'fraudulent':
      return 'Fraudulent transaction'
    case 'requested_by_customer':
      return 'Customer request'
    case 'expired_uncaptured_charge':
      return 'Expired uncaptured charge'
    case 'admin_adjustment':
      return 'Admin adjustment'
    default:
      return 'Other'
  }
}

export function parseAmountInput(value: string, _currency: Currency): number | null {
  if (!value) return null
  const cleaned = value.replace(/[,\s]/g, '')
  const parsed = Number.parseFloat(cleaned)
  if (!Number.isFinite(parsed)) return null
  if (parsed < 0) return null
  return parsed
}

export function formatPercent(value: number, fractionDigits: number = 1): string {
  return new Intl.NumberFormat('en-US', { style: 'percent', minimumFractionDigits: fractionDigits, maximumFractionDigits: fractionDigits }).format(value / 100)
}

export function isFinalPaymentStatus(status: PaymentStatus): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled' || status === 'expired' || status === 'refunded' || status === 'partially_refunded'
}

export function isFailureStatus(status: PaymentStatus): boolean {
  return status === 'failed' || status === 'cancelled' || status === 'expired'
}
