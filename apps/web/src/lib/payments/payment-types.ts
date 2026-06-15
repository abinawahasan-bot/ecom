export type PaymentProvider = 'stripe' | 'midtrans'

export type PaymentStatus =
  | 'requires_payment_method'
  | 'requires_confirmation'
  | 'requires_action'
  | 'processing'
  | 'succeeded'
  | 'failed'
  | 'cancelled'
  | 'expired'
  | 'refunded'
  | 'partially_refunded'

export type PaymentMethodKind = 'card' | 'bank_transfer' | 'e_wallet' | 'virtual_account' | 'qris' | 'convenience_store' | 'paypal' | 'apple_pay' | 'google_pay' | 'klarna'

export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'IDR' | 'AUD' | 'CAD' | 'SGD'

export interface PaymentAmount {
  amount: number
  currency: Currency
}

export interface PaymentLineItem {
  productId: string
  variantId: string
  name: string
  quantity: number
  unitAmount: number
  totalAmount: number
}

export interface PaymentCustomer {
  id?: string
  email: string
  firstName?: string
  lastName?: string
  phone?: string
}

export interface PaymentBillingDetails {
  name: string
  email: string
  phone?: string
  address: {
    street1: string
    street2?: string
    city: string
    region: string
    postalCode: string
    countryCode: string
  }
}

export interface PaymentMetadata {
  orderId: string
  orderNumber: string
  integration?: string
  [key: string]: string | undefined
}

export interface PaymentIntent {
  id: string
  provider: PaymentProvider
  providerIntentId: string
  clientSecret?: string
  status: PaymentStatus
  amount: PaymentAmount
  captureMethod: 'automatic' | 'manual'
  confirmationMethod: 'automatic' | 'manual'
  customer: PaymentCustomer
  metadata: PaymentMetadata
  paymentMethodId?: string
  redirectUrl?: string
  nextAction?: PaymentNextAction
  createdAt: string
  updatedAt: string
  expiresAt?: string
  lastError?: PaymentError
}

export interface PaymentNextAction {
  type: 'redirect' | 'use_stripe_sdk' | 'verify_with_microdeposits' | 'open_pay_later'
  redirectUrl?: string
  returnUrl?: string
  method?: 'GET' | 'POST'
  description?: string
}

export interface PaymentError {
  code: string
  message: string
  declineCode?: string
  providerCode?: string
  param?: string
  type: 'card_error' | 'api_error' | 'authentication_error' | 'invalid_request_error' | 'rate_limit_error' | 'idempotency_error' | 'provider_error'
  retriable: boolean
}

export interface PaymentMethod {
  id: string
  provider: PaymentProvider
  providerMethodId: string
  kind: PaymentMethodKind
  displayName: string
  last4?: string
  brand?: string
  expiryMonth?: number
  expiryYear?: number
  billingDetails?: PaymentBillingDetails
  customerId?: string
  createdAt: string
}

export interface Refund {
  id: string
  provider: PaymentProvider
  providerRefundId: string
  paymentIntentId: string
  amount: PaymentAmount
  reason: 'duplicate' | 'fraudulent' | 'requested_by_customer' | 'expired_uncaptured_charge' | 'admin_adjustment'
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled' | 'requires_action'
  description?: string
  failureReason?: string
  metadata: PaymentMetadata
  createdAt: string
  updatedAt: string
  settledAt?: string
}

export interface WebhookEvent {
  id: string
  provider: PaymentProvider
  type: string
  apiVersion?: string
  created: number
  data: unknown
  livemode: boolean
  pendingWebhooks: number
  request?: { id?: string; idempotencyKey?: string }
  signatureVerified: boolean
  receivedAt: string
  processedAt?: string
  processingError?: string
}

export interface PaymentResult<T> {
  ok: boolean
  data?: T
  error?: PaymentError
  retryAfterMs?: number
  requestId?: string
}

export interface IdempotencyRecord<T> {
  key: string
  endpoint: string
  payloadHash: string
  result: PaymentResult<T>
  createdAt: string
  expiresAt: string
}

export interface CreatePaymentInput {
  orderId: string
  orderNumber: string
  amount: PaymentAmount
  captureMethod?: 'automatic' | 'manual'
  confirmationMethod?: 'automatic' | 'manual'
  customer: PaymentCustomer
  paymentMethodKind?: PaymentMethodKind
  returnUrl?: string
  cancelUrl?: string
  description?: string
  metadata?: Record<string, string | undefined>
  idempotencyKey?: string
}

export interface CreateRefundInput {
  paymentIntentId: string
  amount?: PaymentAmount
  reason: Refund['reason']
  description?: string
  metadata?: Record<string, string | undefined>
  idempotencyKey?: string
}

export interface ProviderServiceConfig {
  provider: PaymentProvider
  apiKey: string
  secretKey?: string
  publishableKey?: string
  webhookSecret?: string
  environment: 'sandbox' | 'production'
  apiBaseUrl: string
  defaultCurrency: Currency
  timeoutMs: number
}

export interface PaymentProviderService {
  readonly provider: PaymentProvider
  createPaymentIntent(input: CreatePaymentInput): Promise<PaymentResult<PaymentIntent>>
  retrievePaymentIntent(intentId: string): Promise<PaymentResult<PaymentIntent>>
  confirmPaymentIntent(intentId: string, paymentMethodData?: Record<string, unknown>): Promise<PaymentResult<PaymentIntent>>
  cancelPaymentIntent(intentId: string, reason?: string): Promise<PaymentResult<PaymentIntent>>
  createRefund(input: CreateRefundInput): Promise<PaymentResult<Refund>>
  retrieveRefund(refundId: string): Promise<PaymentResult<Refund>>
  listRefunds(paymentIntentId: string): Promise<PaymentResult<Refund[]>>
  verifyWebhook(payload: string | Buffer, signature: string | null): PaymentResult<WebhookEvent>
  constructEventFromPayload(payload: string | Buffer, signature: string | null): Promise<PaymentResult<WebhookEvent>>
}
