import { describe, it, expect } from 'vitest'
import {
  IdempotencyConflictError,
  PaymentProviderError,
  SignatureVerificationError,
  WebhookProcessingError,
} from './payment-errors'

describe('PaymentProviderError', () => {
  it('captures all fields', () => {
    const err = new PaymentProviderError('Card declined', {
      code: 'card_declined',
      provider: 'stripe',
      status: 402,
      retriable: false,
      providerCode: 'card_declined',
      declineCode: 'generic_decline',
      param: 'card',
    })
    expect(err.name).toBe('PaymentProviderError')
    expect(err.message).toBe('Card declined')
    expect(err.code).toBe('card_declined')
    expect(err.status).toBe(402)
    expect(err.retriable).toBe(false)
    expect(err.declineCode).toBe('generic_decline')
  })
  it('maps to PaymentError shape', () => {
    const err = new PaymentProviderError('Bad request', { code: 'invalid_request', provider: 'stripe', status: 400, retriable: false })
    const pe = err.toPaymentError()
    expect(pe.code).toBe('invalid_request')
    expect(pe.type).toBe('invalid_request_error')
  })
  it('maps card errors', () => {
    const err = new PaymentProviderError('Decline', { code: 'card_declined', provider: 'stripe', status: 402, retriable: false })
    expect(err.toPaymentError().type).toBe('card_error')
  })
  it('maps authentication errors', () => {
    const err = new PaymentProviderError('Bad key', { code: 'invalid_api_key', provider: 'stripe', status: 401, retriable: false })
    expect(err.toPaymentError().type).toBe('authentication_error')
  })
  it('maps rate limit errors', () => {
    const err = new PaymentProviderError('Slow down', { code: 'rate_limited', provider: 'stripe', status: 429, retriable: true })
    expect(err.toPaymentError().type).toBe('rate_limit_error')
    expect(err.toPaymentError().retriable).toBe(true)
  })
  it('maps idempotency errors', () => {
    const err = new PaymentProviderError('Conflict', { code: 'idempotency_conflict', provider: 'stripe', status: 409, retriable: false })
    expect(err.toPaymentError().type).toBe('idempotency_error')
  })
  it('maps unknown to api_error', () => {
    const err = new PaymentProviderError('Server down', { code: 'unknown', provider: 'stripe', status: 500, retriable: true })
    expect(err.toPaymentError().type).toBe('api_error')
  })
})

describe('SignatureVerificationError', () => {
  it('captures fields', () => {
    const err = new SignatureVerificationError('Bad sig', 'stripe', 'mismatch')
    expect(err.name).toBe('SignatureVerificationError')
    expect(err.provider).toBe('stripe')
    expect(err.code).toBe('mismatch')
  })
})

describe('WebhookProcessingError', () => {
  it('captures fields', () => {
    const err = new WebhookProcessingError('Failed', 'evt_1', 'processing_error')
    expect(err.name).toBe('WebhookProcessingError')
    expect(err.eventId).toBe('evt_1')
  })
})

describe('IdempotencyConflictError', () => {
  it('captures key', () => {
    const err = new IdempotencyConflictError('idem_1')
    expect(err.idempotencyKey).toBe('idem_1')
    expect(err.name).toBe('IdempotencyConflictError')
  })
})
