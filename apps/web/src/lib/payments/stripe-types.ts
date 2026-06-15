import type { Currency, PaymentAmount, PaymentError, PaymentMethodKind, PaymentStatus } from './payment-types'

export interface StripeAddress {
  city?: string
  country?: string
  line1?: string
  line2?: string
  postal_code?: string
  state?: string
}

export interface StripeBillingDetails {
  address?: StripeAddress
  email?: string
  name?: string
  phone?: string
}

export interface StripePaymentMethod {
  id: string
  object: 'payment_method'
  type: 'card' | 'sepa_debit' | 'ideal' | 'sofort' | 'ach' | 'alipay' | 'paypal' | 'klarna'
  billing_details: StripeBillingDetails
  card?: {
    brand: string
    country?: string
    exp_month: number
    exp_year: number
    fingerprint?: string
    funding: 'credit' | 'debit' | 'prepaid' | 'unknown'
    last4: string
    three_d_secure_usage?: { supported: boolean }
  }
  created: number
  customer?: string
  metadata: Record<string, string>
}

export interface StripePaymentIntentObject {
  id: string
  object: 'payment_intent'
  amount: number
  amount_capturable?: number
  amount_received?: number
  application?: string
  application_fee_amount?: number
  canceled_at?: number
  cancellation_reason?: string
  capture_method: 'automatic' | 'manual' | 'automatic_async'
  client_secret: string
  confirmation_method: 'automatic' | 'manual'
  created: number
  currency: string
  customer?: string
  description?: string
  invoice?: string
  last_payment_error?: {
    code?: string
    decline_code?: string
    message: string
    payment_method?: { id: string }
    type: 'api_error' | 'card_error' | 'idempotency_error' | 'invalid_request_error' | 'authentication_error' | 'rate_limit_error'
  }
  livemode: boolean
  metadata: Record<string, string>
  next_action?: {
    type: string
    redirect_to_url?: { return_url: string; url: string }
    use_stripe_sdk?: Record<string, unknown>
    verify_with_microdeposits?: Record<string, unknown>
  }
  payment_method?: string
  payment_method_options?: Record<string, unknown>
  payment_method_types: string[]
  receipt_email?: string
  setup_future_usage?: 'on_session' | 'off_session'
  shipping?: StripeShippingDetails
  status: 'requires_payment_method' | 'requires_confirmation' | 'requires_action' | 'processing' | 'requires_capture' | 'canceled' | 'succeeded'
  next_action_type?: string
}

export interface StripeShippingDetails {
  address: StripeAddress
  carrier?: string
  name: string
  phone?: string
  tracking_number?: string
}

export interface StripeRefundObject {
  id: string
  object: 'refund'
  amount: number
  balance_transaction?: string
  charge?: string
  created: number
  currency: string
  description?: string
  failure_balance_transaction?: string
  failure_reason?: 'lost_or_stolen_card' | 'expired_or_canceled_card' | 'unknown'
  metadata: Record<string, string>
  payment_intent?: string
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer'
  receipt_number?: string
  source_transfer_reversal?: string
  status: 'pending' | 'succeeded' | 'failed' | 'canceled' | 'requires_action'
  transfer_reversal?: string
}

export interface StripeChargeObject {
  id: string
  object: 'charge'
  amount: number
  amount_captured: number
  amount_refunded: number
  application?: string
  application_fee?: string
  balance_transaction?: string
  billing_details: StripeBillingDetails
  captured: boolean
  created: number
  currency: string
  customer?: string
  description?: string
  disputed: boolean
  failure_balance_transaction?: string
  failure_code?: string
  failure_message?: string
  fraud_details?: Record<string, string>
  invoice?: string
  livemode: boolean
  metadata: Record<string, string>
  paid: boolean
  payment_intent?: string
  payment_method?: string
  payment_method_details?: { type: string; card?: { last4: string; brand: string } }
  receipt_email?: string
  receipt_number?: string
  receipt_url?: string
  refunded: boolean
  shipping?: StripeShippingDetails
  status: 'succeeded' | 'pending' | 'failed'
}

export interface StripeEvent {
  id: string
  object: 'event'
  api_version: string
  created: number
  data: {
    object: StripePaymentIntentObject | StripeRefundObject | StripeChargeObject | StripePaymentMethod | Record<string, unknown>
    previous_attributes?: Record<string, unknown>
  }
  livemode: boolean
  pending_webhooks: number
  request: { id?: string; idempotency_key?: string }
  type: string
}

export interface StripeError {
  type: 'api_error' | 'card_error' | 'idempotency_error' | 'invalid_request_error' | 'authentication_error' | 'rate_limit_error'
  code?: string
  decline_code?: string
  doc_url?: string
  message: string
  param?: string
  payment_intent?: { id: string }
  payment_method?: { id: string }
}

export interface StripeCreatePaymentIntentRequest {
  amount: number
  currency: string
  capture_method?: 'automatic' | 'manual'
  confirmation_method?: 'automatic' | 'manual'
  customer?: string
  description?: string
  metadata?: Record<string, string>
  payment_method_types?: string[]
  receipt_email?: string
  shipping?: StripeShippingDetails
  return_url?: string
  confirm?: boolean
  off_session?: boolean
  payment_method?: string
  payment_method_data?: Record<string, unknown>
}

export interface StripeCreateRefundRequest {
  payment_intent?: string
  charge?: string
  amount?: number
  currency?: string
  reason?: 'duplicate' | 'fraudulent' | 'requested_by_customer'
  refund_application_fee?: boolean
  reverse_transfer?: boolean
  metadata?: Record<string, string>
}

export interface StripeListRefundsResponse {
  object: 'list'
  data: StripeRefundObject[]
  has_more: boolean
  url: string
}

export function stripeErrorToPaymentError(err: StripeError, _requestId?: string): PaymentError {
  return {
    code: err.code ?? err.type,
    message: err.message,
    type: err.type,
    retriable: err.type === 'api_error' || err.type === 'rate_limit_error',
    ...(err.code !== undefined ? { providerCode: err.code } : {}),
    ...(err.decline_code !== undefined ? { declineCode: err.decline_code } : {}),
    ...(err.param !== undefined ? { param: err.param } : {}),
  }
}

export function stripePaymentIntentToInternal(pi: StripePaymentIntentObject): {
  id: string
  providerIntentId: string
  clientSecret: string
  status: PaymentStatus
  amount: PaymentAmount
  captureMethod: 'automatic' | 'manual'
  confirmationMethod: 'automatic' | 'manual'
  paymentMethodId?: string
  nextActionType?: string
  redirectUrl?: string
  returnUrl?: string
  lastError?: PaymentError
} {
  const status = pi.status === 'canceled' ? 'cancelled' : pi.status === 'requires_capture' ? 'processing' : (pi.status as PaymentStatus)
  return {
    id: pi.id,
    providerIntentId: pi.id,
    clientSecret: pi.client_secret,
    status,
    amount: { amount: pi.amount, currency: pi.currency.toUpperCase() as Currency },
    captureMethod: pi.capture_method === 'manual' ? 'manual' : 'automatic',
    confirmationMethod: pi.confirmation_method,
    ...(pi.payment_method !== undefined ? { paymentMethodId: pi.payment_method } : {}),
    ...(pi.next_action?.type !== undefined ? { nextActionType: pi.next_action.type } : {}),
    ...(pi.next_action?.redirect_to_url?.url !== undefined ? { redirectUrl: pi.next_action.redirect_to_url.url } : {}),
    ...(pi.next_action?.redirect_to_url?.return_url !== undefined ? { returnUrl: pi.next_action.redirect_to_url.return_url } : {}),
    ...(pi.last_payment_error !== undefined ? { lastError: stripeErrorToPaymentError(pi.last_payment_error) } : {}),
  }
}

export function stripePaymentMethodKind(type: string): PaymentMethodKind {
  switch (type) {
    case 'card':
    case 'sepa_debit':
      return 'card'
    case 'ideal':
    case 'sofort':
    case 'ach':
      return 'bank_transfer'
    case 'alipay':
    case 'paypal':
      return 'paypal'
    case 'klarna':
      return 'klarna'
    default:
      return 'card'
  }
}
