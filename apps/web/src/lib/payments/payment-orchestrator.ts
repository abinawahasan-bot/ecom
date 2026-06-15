import { PAYMENT_CONFIG } from './payment-config'
import { idempotencyCheck, idempotencyStore, newIdempotencyKey } from './payment-store'
import { MidtransPaymentService } from './midtrans-service'
import { StripePaymentService } from './stripe-service'
import type {
  CreatePaymentInput,
  CreateRefundInput,
  PaymentIntent,
  PaymentProvider,
  PaymentProviderService,
  PaymentResult,
  Refund,
  WebhookEvent,
} from './payment-types'
import type { PaymentStore } from './payment-store'

export interface PaymentOrchestratorOptions {
  store: PaymentStore
  stripeService?: StripePaymentService
  midtransService?: MidtransPaymentService
}

export class PaymentOrchestrator {
  private store: PaymentStore
  private stripe: StripePaymentService
  private midtrans: MidtransPaymentService

  constructor(options: PaymentOrchestratorOptions) {
    this.store = options.store
    this.stripe = options.stripeService ?? new StripePaymentService()
    this.midtrans = options.midtransService ?? new MidtransPaymentService()
  }

  getStore(): PaymentStore {
    return this.store
  }

  getService(provider: PaymentProvider): PaymentProviderService {
    return provider === 'stripe' ? this.stripe : this.midtrans
  }

  async createPaymentIntent(
    input: CreatePaymentInput,
    provider: PaymentProvider = PAYMENT_CONFIG.defaultProvider,
  ): Promise<PaymentResult<PaymentIntent>> {
    const endpoint = `POST:/v1/payments/intents:${provider}`
    const idemKey = input.idempotencyKey ?? newIdempotencyKey()
    const replay = idempotencyCheck<PaymentIntent>(this.store, idemKey, endpoint, input, PAYMENT_CONFIG.idempotencyTtlSeconds)
    if (replay.isReplay && replay.cached) {
      return replay.cached
    }
    const service = this.getService(provider)
    const result = await service.createPaymentIntent({ ...input, idempotencyKey: idemKey })
    idempotencyStore(this.store, idemKey, endpoint, input, result, PAYMENT_CONFIG.idempotencyTtlSeconds)
    return result
  }

  async retrievePaymentIntent(
    intentId: string,
    provider: PaymentProvider,
  ): Promise<PaymentResult<PaymentIntent>> {
    return this.getService(provider).retrievePaymentIntent(intentId)
  }

  async confirmPaymentIntent(
    intentId: string,
    provider: PaymentProvider,
    paymentMethodData?: Record<string, unknown>,
  ): Promise<PaymentResult<PaymentIntent>> {
    return this.getService(provider).confirmPaymentIntent(intentId, paymentMethodData)
  }

  async cancelPaymentIntent(
    intentId: string,
    provider: PaymentProvider,
    reason?: string,
  ): Promise<PaymentResult<PaymentIntent>> {
    return this.getService(provider).cancelPaymentIntent(intentId, reason)
  }

  async createRefund(
    input: CreateRefundInput,
    provider: PaymentProvider,
  ): Promise<PaymentResult<Refund>> {
    const endpoint = `POST:/v1/payments/refunds:${provider}`
    const idemKey = input.idempotencyKey ?? newIdempotencyKey()
    const replay = idempotencyCheck<Refund>(this.store, idemKey, endpoint, input, PAYMENT_CONFIG.idempotencyTtlSeconds)
    if (replay.isReplay && replay.cached) {
      return replay.cached
    }
    const service = this.getService(provider)
    const result = await service.createRefund({ ...input, idempotencyKey: idemKey })
    idempotencyStore(this.store, idemKey, endpoint, input, result, PAYMENT_CONFIG.idempotencyTtlSeconds)
    return result
  }

  async retrieveRefund(refundId: string, provider: PaymentProvider): Promise<PaymentResult<Refund>> {
    return this.getService(provider).retrieveRefund(refundId)
  }

  async listRefunds(paymentIntentId: string, provider: PaymentProvider): Promise<PaymentResult<Refund[]>> {
    return this.getService(provider).listRefunds(paymentIntentId)
  }

  async processWebhook(
    payload: string | Buffer,
    signature: string | null,
    provider: PaymentProvider,
  ): Promise<PaymentResult<WebhookEvent>> {
    const service = this.getService(provider)
    const result = await service.constructEventFromPayload(payload, signature)
    if (!result.ok || !result.data) return result
    if (this.store.processedEventIds.has(result.data.id)) {
      return { ok: true, data: { ...result.data, processingError: 'duplicate' } }
    }
    this.store.processedEventIds.add(result.data.id)
    this.store.events.push(result.data)
    return result
  }
}

export function buildDefaultOrchestrator(store: PaymentStore): PaymentOrchestrator {
  return new PaymentOrchestrator({ store })
}
