import { createHash, randomBytes } from 'node:crypto'
import { getProviderConfig } from './payment-config'
import { deriveIdempotencyKey } from './payment-helpers'
import { constructMidtransNotification, verifyMidtransSignature } from './midtrans-callback'
import {
  type MidtransNotificationPayload,
  type MidtransRefundRequest,
  type MidtransStatusResponse,
  internalKindToMidtransPaymentType,
  midtransGrossAmount,
  midtransStatusToPaymentStatus,
} from './midtrans-types'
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

export interface MidtransServiceState {
  transactions: Map<string, MidtransStatusResponse>
  refunds: Map<string, Refund>
  notifications: Map<string, WebhookEvent>
  processedNotificationIds: Set<string>
  failureScenarios: Map<string, { code: string; message: string }>
  expiryTimes: Map<string, string>
}

function createEmptyMidtransState(): MidtransServiceState {
  return {
    transactions: new Map(),
    refunds: new Map(),
    notifications: new Map(),
    processedNotificationIds: new Set(),
    failureScenarios: new Map(),
    expiryTimes: new Map(),
  }
}

export class MidtransPaymentService implements PaymentProviderService {
  readonly provider = 'midtrans' as const
  private state: MidtransServiceState
  private config: ProviderServiceConfig

  constructor(state?: MidtransServiceState, config?: ProviderServiceConfig) {
    this.state = state ?? createEmptyMidtransState()
    this.config = config ?? getProviderConfig('midtrans')
  }

  getState(): MidtransServiceState {
    return this.state
  }

  setFailureScenario(orderId: string, scenario: { code: string; message: string } | null): void {
    if (scenario === null) {
      this.state.failureScenarios.delete(orderId)
    } else {
      this.state.failureScenarios.set(orderId, scenario)
    }
  }

  async createPaymentIntent(input: CreatePaymentInput): Promise<PaymentResult<PaymentIntent>> {
    if (input.amount.amount <= 0) {
      return {
        ok: false,
        error: { code: 'invalid_amount', message: 'Amount must be greater than zero', type: 'invalid_request_error', retriable: false, param: 'amount' },
      }
    }
    const paymentType = input.paymentMethodKind ? internalKindToMidtransPaymentType(input.paymentMethodKind) ?? 'credit_card' : 'credit_card'
    const transactionId = `${input.orderNumber}-${Date.now()}-${randomBytes(4).toString('hex')}`
    const now = new Date()
    const expiryDuration = 60
    const expiry = new Date(now.getTime() + expiryDuration * 60 * 1000)
    const failure = this.state.failureScenarios.get(input.orderId)
    const statusResp: MidtransStatusResponse = {
      transaction_id: transactionId,
      order_id: input.orderId,
      gross_amount: midtransGrossAmount(input.amount.amount, input.amount.currency).toString(),
      payment_type: paymentType,
      transaction_time: now.toISOString(),
      transaction_status: failure ? 'deny' : 'pending',
      signature_key: createHash('sha512').update(`${input.orderId}201${midtransGrossAmount(input.amount.amount, input.amount.currency).toString()}${this.config.apiKey}`).digest('hex'),
      ...(failure ? { fraud_status: 'deny' as const } : {}),
    }
    this.state.transactions.set(transactionId, statusResp)
    this.state.expiryTimes.set(input.orderId, expiry.toISOString())
    const redirectUrl = `${this.config.apiBaseUrl.replace('/v2', '')}/snap/v1/transactions/${transactionId}`
    const intent: PaymentIntent = {
      id: transactionId,
      provider: 'midtrans',
      providerIntentId: transactionId,
      status: midtransStatusToPaymentStatus(statusResp.transaction_status, statusResp.fraud_status),
      amount: input.amount,
      captureMethod: input.captureMethod ?? 'automatic',
      confirmationMethod: input.confirmationMethod ?? 'automatic',
      customer: input.customer,
      metadata: { orderId: input.orderId, orderNumber: input.orderNumber, ...(input.metadata ?? {}) },
      redirectUrl,
      nextAction: { type: 'redirect', redirectUrl, ...(input.returnUrl !== undefined ? { returnUrl: input.returnUrl } : {}), method: 'GET', description: 'Customer must complete payment on Midtrans' },
      createdAt: now.toISOString(),
      updatedAt: now.toISOString(),
      expiresAt: expiry.toISOString(),
      ...(failure ? {
        lastError: { code: failure.code, message: failure.message, type: 'card_error', retriable: false, providerCode: failure.code },
      } : {}),
    }
    if (failure) {
      return { ok: false, error: intent.lastError!, data: intent }
    }
    return { ok: true, data: intent, requestId: `req_${randomBytes(8).toString('hex')}` }
  }

  async retrievePaymentIntent(intentId: string): Promise<PaymentResult<PaymentIntent>> {
    const tx = this.state.transactions.get(intentId)
    if (!tx) {
      return { ok: false, error: { code: 'transaction_not_found', message: `Transaction ${intentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    const intent: PaymentIntent = {
      id: tx.transaction_id,
      provider: 'midtrans',
      providerIntentId: tx.transaction_id,
      status: midtransStatusToPaymentStatus(tx.transaction_status, tx.fraud_status),
      amount: { amount: Number.parseFloat(tx.gross_amount), currency: (tx.currency ?? 'IDR').toUpperCase() as PaymentIntent['amount']['currency'] },
      captureMethod: 'automatic',
      confirmationMethod: 'automatic',
      customer: { email: 'unknown@example.com' },
      metadata: { orderId: tx.order_id, orderNumber: tx.order_id },
      ...(tx.finish_redirect_url ? { redirectUrl: tx.finish_redirect_url } : {}),
      createdAt: tx.transaction_time,
      updatedAt: new Date().toISOString(),
      ...(this.state.expiryTimes.get(tx.order_id) !== undefined ? { expiresAt: this.state.expiryTimes.get(tx.order_id)! } : {}),
    }
    return { ok: true, data: intent }
  }

  async confirmPaymentIntent(intentId: string, paymentMethodData?: Record<string, unknown>): Promise<PaymentResult<PaymentIntent>> {
    const tx = this.state.transactions.get(intentId)
    if (!tx) {
      return { ok: false, error: { code: 'transaction_not_found', message: `Transaction ${intentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    const simulated = paymentMethodData?.['simulated_status'] as MidtransStatusResponse['transaction_status'] | undefined
    if (simulated) {
      const updated: MidtransStatusResponse = { ...tx, transaction_status: simulated, fraud_status: simulated === 'deny' ? 'deny' : 'accept' }
      this.state.transactions.set(intentId, updated)
      return this.retrievePaymentIntent(intentId)
    }
    if (tx.transaction_status === 'pending' || tx.transaction_status === 'authorize') {
      return this.retrievePaymentIntent(intentId)
    }
    return this.retrievePaymentIntent(intentId)
  }

  async cancelPaymentIntent(intentId: string, _reason?: string): Promise<PaymentResult<PaymentIntent>> {
    const tx = this.state.transactions.get(intentId)
    if (!tx) {
      return { ok: false, error: { code: 'transaction_not_found', message: `Transaction ${intentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    if (tx.transaction_status === 'settlement' || tx.transaction_status === 'capture') {
      return { ok: false, error: { code: 'invalid_state', message: 'Cannot cancel a settled transaction', type: 'invalid_request_error', retriable: false } }
    }
    const updated: MidtransStatusResponse = { ...tx, transaction_status: 'cancel' }
    this.state.transactions.set(intentId, updated)
    return this.retrievePaymentIntent(intentId)
  }

  async createRefund(input: CreateRefundInput): Promise<PaymentResult<Refund>> {
    const intent = this.state.transactions.get(input.paymentIntentId)
    if (!intent) {
      return { ok: false, error: { code: 'transaction_not_found', message: `Transaction ${input.paymentIntentId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    if (intent.transaction_status !== 'settlement' && intent.transaction_status !== 'capture' && intent.transaction_status !== 'refund' && intent.transaction_status !== 'partial_refund') {
      return { ok: false, error: { code: 'invalid_state', message: 'Transaction is not in a refundable state', type: 'invalid_request_error', retriable: false } }
    }
    const refundAmount = input.amount?.amount ?? Number.parseFloat(intent.gross_amount)
    const refundId = `refund_${input.paymentIntentId}_${randomBytes(6).toString('hex')}`
    const now = new Date().toISOString()
    const refund: Refund = {
      id: refundId,
      provider: 'midtrans',
      providerRefundId: refundId,
      paymentIntentId: intent.transaction_id,
      amount: input.amount ?? { amount: refundAmount, currency: (intent.currency ?? 'IDR').toUpperCase() as Refund['amount']['currency'] },
      reason: input.reason,
      status: 'succeeded',
      ...(input.description !== undefined ? { description: input.description } : {}),
      metadata: { orderId: intent.order_id, orderNumber: intent.order_id, ...(input.metadata ?? {}) },
      createdAt: now,
      updatedAt: now,
      settledAt: now,
    }
    this.state.refunds.set(refundId, refund)
    const totalRefunded = (Number(intent.gross_amount) + refundAmount)
    const isFull = totalRefunded >= Number(intent.gross_amount) * 2
    const updated: MidtransStatusResponse = { ...intent, transaction_status: isFull ? 'refund' : 'partial_refund' }
    this.state.transactions.set(intent.transaction_id, updated)
    return { ok: true, data: refund, requestId: `req_${randomBytes(8).toString('hex')}` }
  }

  async retrieveRefund(refundId: string): Promise<PaymentResult<Refund>> {
    const refund = this.state.refunds.get(refundId)
    if (!refund) {
      return { ok: false, error: { code: 'refund_not_found', message: `Refund ${refundId} not found`, type: 'invalid_request_error', retriable: false } }
    }
    return { ok: true, data: refund }
  }

  async listRefunds(paymentIntentId: string): Promise<PaymentResult<Refund[]>> {
    const list = Array.from(this.state.refunds.values()).filter((r) => r.paymentIntentId === paymentIntentId)
    return { ok: true, data: list }
  }

  verifyWebhook(payload: string | Buffer, _signature: string | null): PaymentResult<WebhookEvent> {
    let parsed: unknown
    try {
      const body = typeof payload === 'string' ? payload : payload.toString('utf8')
      parsed = JSON.parse(body)
    } catch {
      return { ok: false, error: { code: 'invalid_payload', message: 'Failed to parse notification payload', type: 'invalid_request_error', retriable: false } }
    }
    if (!parsed || typeof parsed !== 'object' || !('signature_key' in parsed)) {
      return { ok: false, error: { code: 'invalid_payload', message: 'Missing signature_key in notification', type: 'invalid_request_error', retriable: false } }
    }
    const ok = verifyMidtransSignature(parsed as Pick<MidtransNotificationPayload, 'order_id' | 'status_code' | 'gross_amount' | 'signature_key'>, this.config.apiKey)
    if (!ok) {
      return { ok: false, error: { code: 'invalid_signature', message: 'Midtrans signature verification failed', type: 'authentication_error', retriable: false } }
    }
    const typed = parsed as MidtransNotificationPayload
    return {
      ok: true,
      data: {
        id: typed.transaction_id,
        provider: 'midtrans',
        type: `midtrans.${typed.transaction_status}`,
        apiVersion: 'v2',
        created: Math.floor(new Date(typed.transaction_time).getTime() / 1000),
        data: typed,
        livemode: this.config.environment === 'production',
        pendingWebhooks: 1,
        signatureVerified: true,
        receivedAt: new Date().toISOString(),
      },
    }
  }

  async constructEventFromPayload(payload: string | Buffer, _signature: string | null): Promise<PaymentResult<WebhookEvent>> {
    try {
      const body = typeof payload === 'string' ? payload : payload.toString('utf8')
      const parsed = JSON.parse(body) as unknown
      const notification = constructMidtransNotification(parsed, { serverKey: this.config.apiKey })
      const webhook: WebhookEvent = {
        id: notification.transaction_id,
        provider: 'midtrans',
        type: `midtrans.${notification.transaction_status}`,
        apiVersion: 'v2',
        created: Math.floor(new Date(notification.transaction_time).getTime() / 1000),
        data: notification,
        livemode: this.config.environment === 'production',
        pendingWebhooks: 1,
        signatureVerified: true,
        receivedAt: new Date().toISOString(),
      }
      this.state.notifications.set(webhook.id, webhook)
      return { ok: true, data: webhook }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unknown error'
      return { ok: false, error: { code: 'invalid_signature', message, type: 'authentication_error', retriable: false } }
    }
  }

  processNotification(notification: MidtransNotificationPayload): { isDuplicate: boolean; updated: MidtransStatusResponse | null } {
    if (this.state.processedNotificationIds.has(notification.transaction_id)) {
      return { isDuplicate: true, updated: null }
    }
    this.state.processedNotificationIds.add(notification.transaction_id)
    const existing = this.state.transactions.get(notification.transaction_id)
    if (existing) {
      const updated: MidtransStatusResponse = { ...existing, transaction_status: notification.transaction_status, ...(notification.fraud_status !== undefined ? { fraud_status: notification.fraud_status } : (existing.fraud_status !== undefined ? { fraud_status: existing.fraud_status } : {})) }
      this.state.transactions.set(notification.transaction_id, updated)
      return { isDuplicate: false, updated }
    }
    const tx: MidtransStatusResponse = {
      transaction_id: notification.transaction_id,
      order_id: notification.order_id,
      gross_amount: notification.gross_amount,
      payment_type: notification.payment_type,
      transaction_time: notification.transaction_time,
      transaction_status: notification.transaction_status,
      signature_key: notification.signature_key,
      ...(notification.fraud_status !== undefined ? { fraud_status: notification.fraud_status } : {}),
      ...(notification.bank ? { bank: notification.bank } : {}),
      ...(notification.va_number ? { va_number: notification.va_number } : {}),
      ...(notification.expiry_time ? { expiry_time: notification.expiry_time } : {}),
      ...(notification.finish_redirect_url ? { finish_redirect_url: notification.finish_redirect_url } : {}),
      ...(notification.currency ? { currency: notification.currency } : {}),
    }
    this.state.transactions.set(notification.transaction_id, tx)
    return { isDuplicate: false, updated: tx }
  }
}

export function buildMidtransRefundBody(input: CreateRefundInput, transaction: MidtransStatusResponse): { body: MidtransRefundRequest; url: string } {
  const url = `/v2/${transaction.transaction_id}/refund`
  const body: MidtransRefundRequest = {
    ...(input.amount ? { amount: input.amount.amount } : {}),
    ...(input.description ? { reason: input.description } : { reason: 'Customer requested refund' }),
  }
  return { body, url }
}

export function deriveMidtransIdempotencyKey(input: CreateRefundInput): string {
  return deriveIdempotencyKey('midtrans_refund', input.paymentIntentId, input.amount?.amount ?? 0, input.amount?.currency ?? 'IDR')
}
