import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockCreateRefund = vi.fn()
const mockRetrieveRefund = vi.fn()

vi.mock('@/lib/payments/payment-orchestrator', async () => {
  return {
    PaymentOrchestrator: class {
      createRefund = mockCreateRefund
      retrieveRefund = mockRetrieveRefund
    },
    buildDefaultOrchestrator: () => ({
      createRefund: mockCreateRefund,
      retrieveRefund: mockRetrieveRefund,
    }),
  }
})

vi.mock('@/lib/payments/payment-store', async () => {
  return {
    createPaymentStore: () => ({ orders: new Map(), idempotency: new Map(), events: [], processedEventIds: new Set() }),
    applyRefundToOrder: () => ({
      orderId: 'ord_1',
      orderNumber: 'ORD-001',
      status: 'refunded',
      totalAmount: 1000,
      totalRefunded: 500,
      totalCaptured: 0,
      currency: 'USD',
      provider: 'stripe',
      providerIntentId: 'pi_1',
      refunds: [],
      webhookEvents: [],
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }),
    applyIntentToOrder: () => ({}),
    getOrCreateOrderPaymentState: () => ({}),
    appendWebhookEvent: () => ({ isDuplicate: false, eventId: 'evt_1' }),
    idempotencyCheck: () => ({ isReplay: false }),
    idempotencyStore: () => undefined,
    newIdempotencyKey: () => 'idem_test',
  }
})

beforeEach(() => {
  mockCreateRefund.mockReset()
  mockRetrieveRefund.mockReset()
})

describe('POST /api/v1/payments/refunds', () => {
  it('returns 201 on success', async () => {
    mockCreateRefund.mockResolvedValue({
      ok: true,
      data: { id: 're_1', provider: 'stripe', providerRefundId: 're_1', paymentIntentId: 'pi_1', amount: { amount: 500, currency: 'USD' }, reason: 'requested_by_customer', status: 'succeeded', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      requestId: 'req_1',
    })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentIntentId: 'pi_1', reason: 'requested_by_customer' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(201)
  })
  it('returns 400 on missing paymentIntentId', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ reason: 'requested_by_customer' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on missing reason', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentIntentId: 'pi_1' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on invalid amount', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentIntentId: 'pi_1', reason: 'requested_by_customer', amount: { amount: -1, currency: 'USD' } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on provider failure', async () => {
    mockCreateRefund.mockResolvedValue({ ok: false, error: { code: 'invalid_state', message: 'Not refundable', type: 'invalid_request_error', retriable: false } })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ paymentIntentId: 'pi_1', reason: 'requested_by_customer' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on invalid JSON', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not json',
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
})

describe('GET /api/v1/payments/refunds/[id]', () => {
  it('returns 200 on success', async () => {
    mockRetrieveRefund.mockResolvedValue({ ok: true, data: { id: 're_1', provider: 'stripe', providerRefundId: 're_1', paymentIntentId: 'pi_1', amount: { amount: 500, currency: 'USD' }, reason: 'requested_by_customer', status: 'succeeded', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    const { GET } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds/re_1?provider=stripe')
    const response = await GET(request as never, { params: { id: 're_1' } })
    expect(response.status).toBe(200)
  })
  it('returns 404 on missing', async () => {
    mockRetrieveRefund.mockResolvedValue({ ok: false, error: { code: 'not_found', message: 'not found', type: 'invalid_request_error', retriable: false } })
    const { GET } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/refunds/re_missing')
    const response = await GET(request as never, { params: { id: 're_missing' } })
    expect(response.status).toBe(404)
  })
})
