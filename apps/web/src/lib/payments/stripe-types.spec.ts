import { describe, it, expect } from 'vitest'
import {
  stripeErrorToPaymentError,
  stripePaymentIntentToInternal,
  stripePaymentMethodKind,
} from './stripe-types'
import type { StripePaymentIntentObject } from './stripe-types'

describe('stripeErrorToPaymentError', () => {
  it('maps card errors', () => {
    const err = stripeErrorToPaymentError({
      type: 'card_error',
      code: 'card_declined',
      decline_code: 'generic_decline',
      message: 'Your card was declined.',
    })
    expect(err.type).toBe('card_error')
    expect(err.code).toBe('card_declined')
    expect(err.declineCode).toBe('generic_decline')
  })
  it('marks api_error as retriable', () => {
    const err = stripeErrorToPaymentError({ type: 'api_error', message: 'Internal' })
    expect(err.retriable).toBe(true)
  })
  it('marks card_error as not retriable', () => {
    const err = stripeErrorToPaymentError({ type: 'card_error', message: 'Bad card' })
    expect(err.retriable).toBe(false)
  })
})

describe('stripePaymentIntentToInternal', () => {
  const basePI: StripePaymentIntentObject = {
    id: 'pi_1',
    object: 'payment_intent',
    amount: 1000,
    amount_capturable: 0,
    amount_received: 0,
    capture_method: 'automatic',
    client_secret: 'pi_1_secret_abc',
    confirmation_method: 'automatic',
    created: 1700000000,
    currency: 'usd',
    livemode: false,
    metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' },
    payment_method_types: ['card'],
    status: 'succeeded',
  }
  it('maps succeeded status', () => {
    const result = stripePaymentIntentToInternal(basePI)
    expect(result.status).toBe('succeeded')
    expect(result.amount.amount).toBe(1000)
    expect(result.amount.currency).toBe('USD')
  })
  it('maps canceled to cancelled', () => {
    const result = stripePaymentIntentToInternal({ ...basePI, status: 'canceled' })
    expect(result.status).toBe('cancelled')
  })
  it('maps requires_capture to processing', () => {
    const result = stripePaymentIntentToInternal({ ...basePI, status: 'requires_capture' })
    expect(result.status).toBe('processing')
  })
  it('maps next_action redirect', () => {
    const result = stripePaymentIntentToInternal({
      ...basePI,
      status: 'requires_action',
      next_action: { type: 'redirect_to_url', redirect_to_url: { return_url: 'https://return', url: 'https://redirect' } },
    })
    expect(result.nextActionType).toBe('redirect_to_url')
    expect(result.redirectUrl).toBe('https://redirect')
  })
  it('maps last_payment_error', () => {
    const result = stripePaymentIntentToInternal({
      ...basePI,
      status: 'requires_payment_method',
      last_payment_error: { type: 'card_error', code: 'card_declined', message: 'Decline' },
    })
    expect(result.lastError).toBeDefined()
    expect(result.lastError?.code).toBe('card_declined')
  })
})

describe('stripePaymentMethodKind', () => {
  it('maps card', () => expect(stripePaymentMethodKind('card')).toBe('card'))
  it('maps sepa_debit to card', () => expect(stripePaymentMethodKind('sepa_debit')).toBe('card'))
  it('maps ideal to bank_transfer', () => expect(stripePaymentMethodKind('ideal')).toBe('bank_transfer'))
  it('maps paypal', () => expect(stripePaymentMethodKind('paypal')).toBe('paypal'))
  it('maps klarna', () => expect(stripePaymentMethodKind('klarna')).toBe('klarna'))
  it('falls back to card', () => expect(stripePaymentMethodKind('unknown')).toBe('card'))
})
