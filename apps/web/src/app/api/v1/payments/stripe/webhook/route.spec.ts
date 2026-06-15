import { describe, it, expect, beforeEach, vi } from 'vitest'

const mockGetService = vi.fn()
const mockVerifyWebhook = vi.fn()
const mockCreateIntent = vi.fn()
const mockRetrieveIntent = vi.fn()
const mockConfirmIntent = vi.fn()
const mockCancelIntent = vi.fn()
const mockCreateRefund = vi.fn()

vi.mock('next/server', async () => {
  const actual = await vi.importActual<typeof import('next/server')>('next/server')
  return {
    ...actual,
  }
})

vi.mock('@/lib/payments/payment-orchestrator', async () => {
  return {
    PaymentOrchestrator: class {
      getService = mockGetService
      verifyWebhook = mockVerifyWebhook
      createPaymentIntent = mockCreateIntent
      retrievePaymentIntent = mockRetrieveIntent
      confirmPaymentIntent = mockConfirmIntent
      cancelPaymentIntent = mockCancelIntent
      createRefund = mockCreateRefund
      processWebhook = mockVerifyWebhook
    },
    buildDefaultOrchestrator: () => ({
      getService: mockGetService,
      verifyWebhook: mockVerifyWebhook,
      createPaymentIntent: mockCreateIntent,
      retrievePaymentIntent: mockRetrieveIntent,
      confirmPaymentIntent: mockConfirmIntent,
      cancelPaymentIntent: mockCancelIntent,
      createRefund: mockCreateRefund,
      processWebhook: mockVerifyWebhook,
    }),
  }
})

const mockGetState = vi.fn()
const mockAppendEvent = vi.fn(() => ({ isDuplicate: false, eventId: 'evt_1' }))
const mockApplyIntent = vi.fn()
const mockApplyRefund = vi.fn()
const mockCreateStore = vi.fn(() => ({ orders: new Map(), idempotency: new Map(), events: [], processedEventIds: new Set(), getState: mockGetState }))

vi.mock('@/lib/payments/payment-store', async () => {
  return {
    createPaymentStore: () => mockCreateStore(),
    applyIntentToOrder: () => mockApplyIntent(),
    getOrCreateOrderPaymentState: () => ({}),
    appendWebhookEvent: () => mockAppendEvent(),
    applyRefundToOrder: () => mockApplyRefund(),
    idempotencyCheck: () => ({ isReplay: false }),
    idempotencyStore: () => undefined,
    newIdempotencyKey: () => 'idem_test',
  }
})

beforeEach(() => {
  mockGetService.mockReset()
  mockVerifyWebhook.mockReset()
  mockCreateIntent.mockReset()
  mockRetrieveIntent.mockReset()
  mockConfirmIntent.mockReset()
  mockCancelIntent.mockReset()
  mockCreateRefund.mockReset()
})

describe('Stripe webhook route', () => {
  it('returns 200 on success', async () => {
    mockVerifyWebhook.mockResolvedValue({ ok: true, data: { id: 'evt_1', type: 'payment_intent.succeeded', data: { object: { id: 'pi_1', metadata: { orderId: 'ord_1' } } } } })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/stripe/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': 't=1,v1=abc' },
      body: JSON.stringify({ id: 'evt_1', type: 'payment_intent.succeeded', data: { object: { id: 'pi_1', metadata: { orderId: 'ord_1' } } } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(200)
  })
  it('returns 400 on empty body', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/stripe/webhook', {
      method: 'POST',
      headers: { 'stripe-signature': 't=1,v1=abc' },
      body: '',
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
})
