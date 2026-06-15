import { createHmac, timingSafeEqual } from 'node:crypto'
import { PAYMENT_CONFIG, getProviderConfig } from './payment-config'
import { SignatureVerificationError } from './payment-errors'
import type { StripeEvent } from './stripe-types'

const STRIPE_SIGNATURE_HEADER_TOLERANCE = 300

interface ParsedStripeSignatureHeader {
  timestamp: number
  signatures: string[]
}

export function parseStripeSignatureHeader(header: string | null | undefined): ParsedStripeSignatureHeader | null {
  if (!header || typeof header !== 'string') return null
  const parts = header.split(',').map((p) => p.trim())
  let timestamp: number | null = null
  const signatures: string[] = []
  for (const part of parts) {
    const eq = part.indexOf('=')
    if (eq < 0) continue
    const key = part.slice(0, eq)
    const value = part.slice(eq + 1)
    if (key === 't') {
      const parsed = Number.parseInt(value, 10)
      if (Number.isFinite(parsed)) timestamp = parsed
    } else if (key === 'v1') {
      signatures.push(value)
    }
  }
  if (timestamp === null || signatures.length === 0) return null
  return { timestamp, signatures }
}

export function verifyStripeSignature(
  payload: string | Buffer,
  header: string | null | undefined,
  secret: string,
  toleranceSeconds: number = STRIPE_SIGNATURE_HEADER_TOLERANCE,
  currentTimestamp: number = Math.floor(Date.now() / 1000),
): boolean {
  if (!header) return false
  const parsed = parseStripeSignatureHeader(header)
  if (!parsed) return false
  if (Math.abs(currentTimestamp - parsed.timestamp) > toleranceSeconds) {
    return false
  }
  const body = typeof payload === 'string' ? payload : payload.toString('utf8')
  const signedPayload = `${parsed.timestamp}.${body}`
  const expected = createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex')
  for (const sig of parsed.signatures) {
    if (safeHexEqual(expected, sig)) return true
  }
  return false
}

export function constructStripeEvent(
  payload: string | Buffer,
  header: string | null | undefined,
  options: { secret?: string; toleranceSeconds?: number; currentTimestamp?: number } = {},
): StripeEvent {
  const secret = options.secret ?? getProviderConfig('stripe').webhookSecret ?? ''
  if (!secret) {
    throw new SignatureVerificationError('Stripe webhook secret is not configured', 'stripe', 'missing_secret')
  }
  const ok = verifyStripeSignature(payload, header, secret, options.toleranceSeconds, options.currentTimestamp)
  if (!ok) {
    throw new SignatureVerificationError('Stripe signature verification failed', 'stripe', 'signature_mismatch')
  }
  let event: StripeEvent
  try {
    const body = typeof payload === 'string' ? payload : payload.toString('utf8')
    const parsed = JSON.parse(body) as unknown
    if (!parsed || typeof parsed !== 'object' || !('id' in parsed) || !('type' in parsed)) {
      throw new SignatureVerificationError('Invalid Stripe event payload', 'stripe', 'invalid_payload')
    }
    event = parsed as StripeEvent
  } catch (err) {
    if (err instanceof SignatureVerificationError) throw err
    throw new SignatureVerificationError('Failed to parse Stripe event payload', 'stripe', 'parse_error')
  }
  return event
}

export function safeHexEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false
  try {
    return timingSafeEqual(Buffer.from(a, 'utf8'), Buffer.from(b, 'utf8'))
  } catch {
    return false
  }
}

export function mapStripeEventTypeToInternal(eventType: string): {
  domainEvent: 'payment.succeeded' | 'payment.failed' | 'payment.cancelled' | 'payment.processing' | 'refund.succeeded' | 'refund.failed' | 'payment.method.attached' | 'charge.succeeded' | 'charge.failed' | 'unknown'
  status: 'success' | 'failure' | 'pending' | 'unknown'
} {
  switch (eventType) {
    case 'payment_intent.succeeded':
      return { domainEvent: 'payment.succeeded', status: 'success' }
    case 'payment_intent.payment_failed':
      return { domainEvent: 'payment.failed', status: 'failure' }
    case 'payment_intent.canceled':
      return { domainEvent: 'payment.cancelled', status: 'failure' }
    case 'payment_intent.processing':
    case 'payment_intent.requires_action':
    case 'payment_intent.amount_capturable_updated':
      return { domainEvent: 'payment.processing', status: 'pending' }
    case 'charge.succeeded':
      return { domainEvent: 'charge.succeeded', status: 'success' }
    case 'charge.failed':
      return { domainEvent: 'charge.failed', status: 'failure' }
    case 'charge.refunded':
      return { domainEvent: 'payment.succeeded', status: 'success' }
    case 'refund.created':
    case 'refund.updated':
      return { domainEvent: 'refund.succeeded', status: 'pending' }
    case 'refund.failed':
      return { domainEvent: 'refund.failed', status: 'failure' }
    case 'payment_method.attached':
      return { domainEvent: 'payment.method.attached', status: 'success' }
    default:
      return { domainEvent: 'unknown', status: 'unknown' }
  }
}

export const STRIPE_CONFIG = PAYMENT_CONFIG.providers.stripe
