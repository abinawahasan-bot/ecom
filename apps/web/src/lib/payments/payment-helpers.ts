import { createHash, createHmac, timingSafeEqual } from 'node:crypto'
import type { Currency, PaymentStatus, Refund } from './payment-types'

const ZERO_DECIMAL_CURRENCIES: ReadonlySet<Currency> = new Set(['JPY', 'IDR'])

export function toSmallestUnit(amount: number, currency: Currency): number {
  if (!Number.isFinite(amount)) throw new Error(`Invalid amount: ${amount}`)
  if (amount < 0) throw new Error(`Negative amount: ${amount}`)
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) {
    return Math.round(amount)
  }
  return Math.round(amount * 100)
}

export function fromSmallestUnit(amount: number, currency: Currency): number {
  if (ZERO_DECIMAL_CURRENCIES.has(currency)) {
    return amount
  }
  return Math.round(amount) / 100
}

export function formatPaymentAmount(amount: number, currency: Currency, locale: string = 'en-US'): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2,
    maximumFractionDigits: ZERO_DECIMAL_CURRENCIES.has(currency) ? 0 : 2,
  }).format(amount)
}

export function isPaymentFinal(status: PaymentStatus): boolean {
  return status === 'succeeded' || status === 'failed' || status === 'cancelled' || status === 'expired' || status === 'refunded' || status === 'partially_refunded'
}

export function isPaymentSucceeded(status: PaymentStatus): boolean {
  return status === 'succeeded' || status === 'partially_refunded'
}

export function isPaymentFailed(status: PaymentStatus): boolean {
  return status === 'failed' || status === 'cancelled' || status === 'expired'
}

export function isRefundFinal(refund: Pick<Refund, 'status'>): boolean {
  return refund.status === 'succeeded' || refund.status === 'failed' || refund.status === 'cancelled'
}

export function mapStripeStatusToInternal(stripeStatus: string): PaymentStatus {
  switch (stripeStatus) {
    case 'requires_payment_method':
    case 'requires_confirmation':
    case 'requires_action':
      return stripeStatus
    case 'processing':
      return 'processing'
    case 'succeeded':
      return 'succeeded'
    case 'canceled':
      return 'cancelled'
    case 'requires_capture':
      return 'processing'
    default:
      return 'failed'
  }
}

export function mapMidtransStatusToInternal(
  transactionStatus: string,
  fraudStatus?: string,
): PaymentStatus {
  if (fraudStatus === 'challenge' || fraudStatus === 'deny') {
    return 'failed'
  }
  switch (transactionStatus) {
    case 'capture':
    case 'settlement':
      return 'succeeded'
    case 'pending':
    case 'authorize':
      return 'processing'
    case 'deny':
    case 'cancel':
    case 'failure':
    case 'expire':
      if (transactionStatus === 'expire') return 'expired'
      if (transactionStatus === 'cancel') return 'cancelled'
      return 'failed'
    default:
      return 'failed'
  }
}

export function mapMidtransFraudToInternal(
  fraudStatus?: string,
): 'accept' | 'deny' | 'challenge' | 'unknown' {
  if (!fraudStatus) return 'unknown'
  if (fraudStatus === 'accept' || fraudStatus === 'deny' || fraudStatus === 'challenge') {
    return fraudStatus
  }
  return 'unknown'
}

export function hashPayload(payload: string | Buffer): string {
  const buf = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : Buffer.from(payload)
  return createHash('sha256').update(buf).digest('hex')
}

export function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
  } catch {
    return false
  }
}

export function hmacSha256(secret: string, payload: string | Buffer): string {
  const buf = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : Buffer.from(payload)
  return createHmac('sha256', secret).update(buf).digest('hex')
}

export function sha256Hex(payload: string | Buffer): string {
  const buf = typeof payload === 'string' ? Buffer.from(payload, 'utf8') : Buffer.from(payload)
  return createHash('sha256').update(buf).digest('hex')
}

export function normalizeProviderErrorCode(raw: string): string {
  return raw
    .toLowerCase()
    .replace(/^payment_/, '')
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/_+/g, '_')
    .replace(/^_|_$/g, '')
}

export function deriveIdempotencyKey(
  prefix: string,
  orderId: string,
  amount: number,
  currency: Currency,
  attempt: number = 1,
): string {
  const body = `${prefix}:${orderId}:${amount}:${currency}:${attempt}`
  return `${prefix}_${createHash('sha256').update(body).digest('hex').slice(0, 24)}`
}
