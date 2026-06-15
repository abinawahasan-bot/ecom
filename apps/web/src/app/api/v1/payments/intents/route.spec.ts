import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockCreateIntent = vi.fn()
const mockRetrieve = vi.fn()
const mockConfirm = vi.fn()
const mockCancel = vi.fn()

vi.mock('@/lib/payments/payment-orchestrator', async () => {
  return {
    PaymentOrchestrator: class {
      createPaymentIntent = mockCreateIntent
      retrievePaymentIntent = mockRetrieve
      confirmPaymentIntent = mockConfirm
      cancelPaymentIntent = mockCancel
    },
    buildDefaultOrchestrator: () => ({
      createPaymentIntent: mockCreateIntent,
      retrievePaymentIntent: mockRetrieve,
      confirmPaymentIntent: mockConfirm,
      cancelPaymentIntent: mockCancel,
    }),
  }
})

vi.mock('@/lib/payments/payment-store', async () => {
  return {
    createPaymentStore: () => ({ orders: new Map(), idempotency: new Map(), events: [], processedEventIds: new Set() }),
    applyIntentToOrder: () => ({}),
    getOrCreateOrderPaymentState: () => ({}),
    appendWebhookEvent: () => ({ isDuplicate: false, eventId: 'evt_1' }),
    applyRefundToOrder: () => null,
    idempotencyCheck: () => ({ isReplay: false }),
    idempotencyStore: () => undefined,
    newIdempotencyKey: () => 'idem_test',
  }
})

beforeEach(() => {
  mockCreateIntent.mockReset()
  mockRetrieve.mockReset()
  mockConfirm.mockReset()
  mockCancel.mockReset()
})

describe('POST /api/v1/payments/intents', () => {
  it('returns 201 on success', async () => {
    mockCreateIntent.mockResolvedValue({ ok: true, data: { id: 'pi_1', provider: 'stripe', providerIntentId: 'pi_1', status: 'requires_payment_method', amount: { amount: 1000, currency: 'USD' }, captureMethod: 'automatic', confirmationMethod: 'automatic', customer: { email: 'a@b.com' }, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() }, requestId: 'req_1' })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        orderId: 'ord_1',
        orderNumber: 'ORD-001',
        amount: { amount: 1000, currency: 'USD' },
        customer: { email: 'a@b.com' },
      }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(201)
  })
  it('returns 400 on missing orderId', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderNumber: 'ORD-001', amount: { amount: 100, currency: 'USD' }, customer: { email: 'a@b.com' } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on invalid amount', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ord_1', orderNumber: 'ORD-001', amount: { amount: -1, currency: 'USD' }, customer: { email: 'a@b.com' } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on missing customer', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ord_1', orderNumber: 'ORD-001', amount: { amount: 100, currency: 'USD' } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 400 on invalid provider', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ord_1', orderNumber: 'ORD-001', amount: { amount: 100, currency: 'USD' }, customer: { email: 'a@b.com' }, provider: 'invalid' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
  it('returns 402 on payment failure', async () => {
    mockCreateIntent.mockResolvedValue({ ok: false, error: { code: 'card_declined', message: 'Declined', type: 'card_error', retriable: false } })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ orderId: 'ord_1', orderNumber: 'ORD-001', amount: { amount: 100, currency: 'USD' }, customer: { email: 'a@b.com' } }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(402)
  })
  it('returns 400 on invalid JSON', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: 'not json',
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
})

describe('GET /api/v1/payments/intents/[id]', () => {
  it('returns intent on success', async () => {
    mockRetrieve.mockResolvedValue({ ok: true, data: { id: 'pi_1', provider: 'stripe', providerIntentId: 'pi_1', status: 'succeeded', amount: { amount: 1000, currency: 'USD' }, captureMethod: 'automatic', confirmationMethod: 'automatic', customer: { email: 'a@b.com' }, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    const { GET } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_1?provider=stripe')
    const response = await GET(request as never, { params: { id: 'pi_1' } })
    expect(response.status).toBe(200)
  })
  it('returns 404 on missing intent', async () => {
    mockRetrieve.mockResolvedValue({ ok: false, error: { code: 'not_found', message: 'not found', type: 'invalid_request_error', retriable: false } })
    const { GET } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_missing')
    const response = await GET(request as never, { params: { id: 'pi_missing' } })
    expect(response.status).toBe(404)
  })
})

describe('POST /api/v1/payments/intents/[id] (confirm)', () => {
  it('returns 200 on confirmation success', async () => {
    mockConfirm.mockResolvedValue({ ok: true, data: { id: 'pi_1', provider: 'stripe', providerIntentId: 'pi_1', status: 'succeeded', amount: { amount: 1000, currency: 'USD' }, captureMethod: 'automatic', confirmationMethod: 'automatic', customer: { email: 'a@b.com' }, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    const { POST } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_1?provider=stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const response = await POST(request as never, { params: { id: 'pi_1' } })
    expect(response.status).toBe(200)
  })
  it('returns 402 on confirmation failure', async () => {
    mockConfirm.mockResolvedValue({ ok: false, error: { code: 'card_declined', message: 'Declined', type: 'card_error', retriable: false } })
    const { POST } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_1?provider=stripe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    })
    const response = await POST(request as never, { params: { id: 'pi_1' } })
    expect(response.status).toBe(402)
  })
})

describe('DELETE /api/v1/payments/intents/[id]', () => {
  it('returns 200 on cancel', async () => {
    mockCancel.mockResolvedValue({ ok: true, data: { id: 'pi_1', provider: 'stripe', providerIntentId: 'pi_1', status: 'cancelled', amount: { amount: 1000, currency: 'USD' }, captureMethod: 'automatic', confirmationMethod: 'automatic', customer: { email: 'a@b.com' }, metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } })
    const { DELETE } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_1?provider=stripe', { method: 'DELETE' })
    const response = await DELETE(request as never, { params: { id: 'pi_1' } })
    expect(response.status).toBe(200)
  })
  it('returns 400 on cancel failure', async () => {
    mockCancel.mockResolvedValue({ ok: false, error: { code: 'invalid_state', message: 'Bad', type: 'invalid_request_error', retriable: false } })
    const { DELETE } = await import('./[id]/route')
    const request = new Request('http://localhost:3000/api/v1/payments/intents/pi_1?provider=stripe', { method: 'DELETE' })
    const response = await DELETE(request as never, { params: { id: 'pi_1' } })
    expect(response.status).toBe(400)
  })
})
