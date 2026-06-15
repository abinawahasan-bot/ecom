import { createHash, createHmac, randomBytes } from 'node:crypto'
import { getProviderConfig } from './payment-config'
import { deriveIdempotencyKey, mapStripeStatusToInternal } from './payment-helpers'
import { constructStripeEvent, verifyStripeSignature } from './stripe-webhook'
import type {
  CreatePaymentInput,
  CreateRefundInput,
  PaymentIntent,
  PaymentProviderService,
  PaymentResult,
  ProviderServiceConfig,
  Refund,
  WebhookEvent,
} from './payment-types'
import {
  type StripeEvent,
  type StripeRefundObject,
  stripePaymentIntentToInternal,
} from './stripe-types'

export interface StripeServiceState {
  intents: Map<string, PaymentIntent>
  refunds: Map<string, Refund>
  events: Map<string, WebhookEvent>
  processedEventIds: Set<string>
  failureScenarios: Map<string, { type: 'card_declined' | 'insufficient_funds' | 'expired_card' | 'network_error'; message: string }>
}

function createEmptyState(): StripeServiceState {
  return {
    intents: new Map(),
    refunds: new Map(),
    events: new Map(),
    processedEventIds: new Set(),
    failureScenarios: new Map(),
  }
}

export class StripePaymentService implements PaymentProviderService {
  readonly provider = 'stripe' as const
  private state: StripeServiceState
  private config: ProviderServiceConfig

  constructor(state?: StripeServiceState, config?: ProviderServiceConfig) {
    this.state = state ?? createEmptyState()
    this.config = config ?? getProviderConfig('stripe')
  }

  getState(): StripeServiceState {
    return this.state
  }

  setFailureScenario(orderId: string, scenario: { type: 'card_declined' | 'insufficient_funds' | 'expired_card' | 'network_error'; message: string } | null): void {
    if (scenario === null) {
      this.state.failureScenarios.delete(orderId)
    } else {
      this.state.failureScenarios.set(orderId, scenario)
    }
  }

  async createPaymentIntent(input: CreatePaymentInput): Promise<PaymentResult<PaymentIntent>> {
    const idempotencyKey = input.idempotencyKey ?? deriveIdempotencyKey('stripe_pi', input.orderId, input.amount.amount, input.amount.currency)
    void idempotencyKey
    const failure = this.state.failureScenarios.get(input.orderId)
    if (failure) {
      return {
        ok: false,
        error: {
          code: failure.type,
          message: failure.message,
          type: 'card_error',
          retriable: false,
          providerCode: failure.type,
        },
        requestId: `req_${randomBytes(8).toString('hex')}`,
      }
    }
    if (input.amount.amount <= 0) {
      return {
        ok: false,
        error: {
          code: 'invalid_amount',
          message: 'Amount must be greater than zero',
          type: 'invalid_request_error',
          retriable: false,
          param: 'amount',
        },
      }
    }
    const id = `pi_${randomBytes(12).toString('hex')}`
    const now = new Date().toISOString()
    const intent: PaymentIntent = {
      id,
      provider: 'stripe',
      providerIntentId: id,
      clientSecret: `${id}_secret_${randomBytes(16).toString('hex')}`,
      status: input.paymentMethodKind ? 'requires_confirmation' : 'requires_payment_method',
      amount: input.amount,
      captureMethod: input.captureMethod ?? 'automatic',
      confirmationMethod: input.confirmationMethod ?? 'automatic',
      customer: input.customer,
      metadata: {
        orderId: input.orderId,
        orderNumber: input.orderNumber,
        ...(input.metadata ?? {}),
      },
      createdAt: now,
      updatedAt: now,
      ...(input.returnUrl !== undefined ? { nextAction: { type: 'use_stripe_sdk', returnUrl: input.returnUrl, method: 'POST' } } : {}),
    }
    this.state.intents.set(id, intent)
    return {
      ok: true,
      data: intent,
      requestId: `req_${randomBytes(8).toString('hex')}`,
    }
  }

  async retrievePaymentIntent(intentId: string): Promise<PaymentResult<PaymentIntent>> {
    const intent = this.state.intents.get(intentId)
    if (!intent) {
      return {
        ok: false,
        error: {
          code: 'resource_missing',
          message: `Payment intent ${intentId} not found`,
          type: 'invalid_request_error',
          retriable: false,
        },
      }
    }
    return { ok: true, data: intent }
  }

  async confirmPaymentIntent(intentId: string, paymentMethodData?: Record<string, unknown>): Promise<PaymentResult<PaymentIntent>> {
    const intent = this.state.intents.get(intentId)
    if (!intent) {
      return {
        ok: false,
        error: {
          code: 'resource_missing',
          message: `Payment intent ${intentId} not found`,
          type: 'invalid_request_error',
          retriable: false,
        },
      }
    }
    if (intent.status === 'succeeded' || intent.status === 'cancelled' || intent.status === 'refunded') {
      return { ok: false, error: { code: 'invalid_state', message: `Cannot confirm intent in state ${intent.status}`, type: 'invalid_request_error', retriable: false } }
    }
    const now = new Date().toISOString()
    const simulatedStatus = paymentMethodData?.['simulated_status'] as string | undefined
    const orderId = intent.metadata.orderId
    if (!orderId) {
      return { ok: false, error: { code: 'missing_metadata', message: 'Order ID is required in metadata', type: 'invalid_request_error', retriable: false } }
    }
    const failure = this.state.failureScenarios.get(orderId)
    if (failure || simulatedStatus === 'failed') {
      const updated: PaymentIntent = {
        ...intent,
        status: 'failed',
        updatedAt: now,
        lastError: {
          code: failure?.type ?? 'card_declined',
          message: failure?.message ?? 'Payment was declined',
          type: 'card_error',
          retriable: false,
        },
      }
      this.state.intents.set(intentId, updated)
      const failErr = updated.lastError
      return failErr ? { ok: false, error: failErr, data: updated } : { ok: false, data: updated }
    }
    if (simulatedStatus === 'requires_action') {
      const updated: PaymentIntent = {
        ...intent,
        status: 'requires_action',
        updatedAt: now,
        nextAction: {
          type: 'use_stripe_sdk',
          ...(paymentMethodData?.['return_url'] ? { returnUrl: paymentMethodData['return_url'] as string } : {}),
          method: 'POST',
          description: 'Authentication required for this payment method',
        },
      }
      this.state.intents.set(intentId, updated)
      return { ok: true, data: updated }
    }
    const updated: PaymentIntent = {
      ...intent,
      status: intent.captureMethod === 'manual' ? 'processing' : 'succeeded',
      updatedAt: now,
    }
    this.state.intents.set(intentId, updated)
    return { ok: true, data: updated }
  }

  async cancelPaymentIntent(intentId: string, _reason?: string): Promise<PaymentResult<PaymentIntent>> {
    const intent = this.state.intents.get(intentId)
    if (!intent) {
      return { ok: false, error: { code: 'resource_missing', message: `Payment intent ${intentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    if (intent.status === 'succeeded') {
      return { ok: false, error: { code: 'invalid_state', message: 'Cannot cancel a succeeded payment', type: 'invalid_request_error', retriable: false } }
    }
    const now = new Date().toISOString()
    const updated: PaymentIntent = { ...intent, status: 'cancelled', updatedAt: now }
    this.state.intents.set(intentId, updated)
    return { ok: true, data: updated }
  }

  async createRefund(input: CreateRefundInput): Promise<PaymentResult<Refund>> {
    const intent = this.state.intents.get(input.paymentIntentId)
    if (!intent) {
      return { ok: false, error: { code: 'resource_missing', message: `Payment intent ${input.paymentIntentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    if (intent.status !== 'succeeded' && intent.status !== 'partially_refunded') {
      return { ok: false, error: { code: 'invalid_state', message: 'Cannot refund an intent that has not succeeded', type: 'invalid_request_error', retriable: false } }
    }
    const refundAmount = input.amount?.amount ?? intent.amount.amount
    if (refundAmount <= 0) {
      return { ok: false, error: { code: 'invalid_amount', message: 'Refund amount must be greater than zero', type: 'invalid_request_error', retriable: false, param: 'amount' } }
    }
    const refundId = `re_${randomBytes(12).toString('hex')}`
    const now = new Date().toISOString()
    const refund: Refund = {
      id: refundId,
      provider: 'stripe',
      providerRefundId: refundId,
      paymentIntentId: intent.id,
      amount: input.amount ?? intent.amount,
      reason: input.reason,
      status: 'succeeded',
      ...(input.description !== undefined ? { description: input.description } : {}),
      metadata: {
        orderId: intent.metadata.orderId,
        orderNumber: intent.metadata.orderNumber,
        ...(input.metadata ?? {}),
      },
      createdAt: now,
      updatedAt: now,
      settledAt: now,
    }
    this.state.refunds.set(refundId, refund)
    const existingAmountRefunded = intent.metadata['amountRefunded']
    const newAmountRefunded = (typeof existingAmountRefunded === 'string' ? Number(existingAmountRefunded) : 0) + refundAmount
    const isFull = newAmountRefunded >= intent.amount.amount
    const updatedIntent: PaymentIntent = {
      ...intent,
      status: isFull ? 'refunded' : 'partially_refunded',
      updatedAt: now,
      metadata: { ...intent.metadata, amountRefunded: String(newAmountRefunded) },
    }
    this.state.intents.set(intent.id, updatedIntent)
    return { ok: true, data: refund, requestId: `req_${randomBytes(8).toString('hex')}` }
  }

  async retrieveRefund(refundId: string): Promise<PaymentResult<Refund>> {
    const refund = this.state.refunds.get(refundId)
    if (!refund) {
      return { ok: false, error: { code: 'resource_missing', message: `Refund ${refundId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    return { ok: true, data: refund }
  }

  async listRefunds(paymentIntentId: string): Promise<PaymentResult<Refund[]>> {
    const list = Array.from(this.state.refunds.values()).filter((r) => r.paymentIntentId === paymentIntentId)
    return { ok: true, data: list }
  }

  verifyWebhook(payload: string | Buffer, signature: string | null): PaymentResult<WebhookEvent> {
    const ok = verifyStripeSignature(payload, signature, this.config.webhookSecret ?? '')
    if (!ok) {
      return {
        ok: false,
        error: {
          code: 'invalid_signature',
          message: 'Stripe webhook signature verification failed',
          type: 'authentication_error',
          retriable: false,
        },
      }
    }
    let event: StripeEvent
    try {
      const body = typeof payload === 'string' ? payload : payload.toString('utf8')
      event = JSON.parse(body) as StripeEvent
    } catch {
      return {
        ok: false,
        error: { code: 'invalid_payload', message: 'Failed to parse Stripe webhook payload', type: 'invalid_request_error', retriable: false },
      }
    }
    return { ok: true, data: { id: event.id, provider: 'stripe', type: event.type, apiVersion: event.api_version, created: event.created, data: event.data.object, livemode: event.livemode, pendingWebhooks: event.pending_webhooks, request: { ...(event.request.id ? { id: event.request.id } : {}), ...(event.request.idempotency_key ? { idempotencyKey: event.request.idempotency_key } : {}) }, signatureVerified: true, receivedAt: new Date().toISOString() } }
  }

  async constructEventFromPayload(payload: string | Buffer, signature: string | null): Promise<PaymentResult<WebhookEvent>> {
    try {
      const event = constructStripeEvent(payload, signature, { secret: this.config.webhookSecret ?? '' })
      const internal: WebhookEvent = {
        id: event.id,
        provider: 'stripe',
        type: event.type,
        apiVersion: event.api_version,
        created: event.created,
        data: event.data.object,
        livemode: event.livemode,
        pendingWebhooks: event.pending_webhooks,
        request: { ...(event.request.id ? { id: event.request.id } : {}), ...(event.request.idempotency_key ? { idempotencyKey: event.request.idempotency_key } : {}) },
        signatureVerified: true,
        receivedAt: new Date().toISOString(),
      }
      this.state.events.set(internal.id, internal)
      return { ok: true, data: internal }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      return { ok: false, error: { code: 'invalid_signature', message, type: 'authentication_error', retriable: false } }
    }
  }

  ingestSimulatedEvent(event: WebhookEvent): void {
    this.state.events.set(event.id, event)
    this.state.processedEventIds.add(event.id)
  }
}

export function simulateStripeWebhook(
  payload: Record<string, unknown>,
  secret: string,
  timestamp?: number,
): { payload: string; signature: string } {
  const body = JSON.stringify(payload)
  const ts = timestamp ?? Math.floor(Date.now() / 1000)
  const signedPayload = `${ts}.${body}`
  const sig = createHmac('sha256', secret).update(signedPayload, 'utf8').digest('hex')
  void createHash
  return {
    payload: body,
    signature: `t=${ts},v1=${sig}`,
  }
}

export function mapStripeRefundObject(obj: StripeRefundObject): Refund {
  return {
    id: obj.id,
    provider: 'stripe',
    providerRefundId: obj.id,
    paymentIntentId: obj.payment_intent ?? '',
    amount: { amount: obj.amount, currency: obj.currency.toUpperCase() as Refund['amount']['currency'] },
    reason: obj.reason,
    status: obj.status === 'canceled' ? 'cancelled' : obj.status,
    ...(obj.description !== undefined ? { description: obj.description } : {}),
    metadata: { orderId: obj.metadata['orderId'] ?? '', orderNumber: obj.metadata['orderNumber'] ?? '', ...obj.metadata },
    createdAt: new Date(obj.created * 1000).toISOString(),
    updatedAt: new Date(obj.created * 1000).toISOString(),
  }
}

export const _internal = { mapStripeStatusToInternal, stripePaymentIntentToInternal }
