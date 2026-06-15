import type { PaymentError } from './payment-types'

export class PaymentProviderError extends Error {
  readonly code: string
  readonly provider: string
  readonly status: number
  readonly retriable: boolean
  readonly providerCode?: string
  readonly declineCode?: string
  readonly param?: string

  constructor(message: string, options: { code: string; provider: string; status: number; retriable: boolean; providerCode?: string; declineCode?: string; param?: string }) {
    super(message)
    this.name = 'PaymentProviderError'
    this.code = options.code
    this.provider = options.provider
    this.status = options.status
    this.retriable = options.retriable
    if (options.providerCode !== undefined) this.providerCode = options.providerCode
    if (options.declineCode !== undefined) this.declineCode = options.declineCode
    if (options.param !== undefined) this.param = options.param
  }

  toPaymentError(): PaymentError {
    return {
      code: this.code,
      message: this.message,
      type: this.mapType(),
      retriable: this.retriable,
      ...(this.providerCode !== undefined ? { providerCode: this.providerCode } : {}),
      ...(this.declineCode !== undefined ? { declineCode: this.declineCode } : {}),
      ...(this.param !== undefined ? { param: this.param } : {}),
    }
  }

  private mapType(): PaymentError['type'] {
    if (this.code === 'card_declined' || this.code === 'insufficient_funds' || this.code === 'incorrect_cvc' || this.code === 'expired_card') {
      return 'card_error'
    }
    if (this.code === 'invalid_api_key' || this.code === 'authentication_required') {
      return 'authentication_error'
    }
    if (this.code === 'rate_limited') {
      return 'rate_limit_error'
    }
    if (this.code === 'idempotency_conflict' || this.code === 'idempotency_key_in_use') {
      return 'idempotency_error'
    }
    if (this.code === 'invalid_request' || this.code === 'invalid_argument') {
      return 'invalid_request_error'
    }
    return 'api_error'
  }
}

export class SignatureVerificationError extends Error {
  readonly code: string
  readonly provider: string
  constructor(message: string, provider: string, code: string) {
    super(message)
    this.name = 'SignatureVerificationError'
    this.code = code
    this.provider = provider
  }
}

export class WebhookProcessingError extends Error {
  readonly eventId: string
  readonly code: string
  constructor(message: string, eventId: string, code: string) {
    super(message)
    this.name = 'WebhookProcessingError'
    this.eventId = eventId
    this.code = code
  }
}

export class IdempotencyConflictError extends Error {
  readonly idempotencyKey: string
  constructor(key: string) {
    super(`Idempotency key "${key}" was used with different parameters`)
    this.name = 'IdempotencyConflictError'
    this.idempotencyKey = key
  }
}
