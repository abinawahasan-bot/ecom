import { describe, it, expect, vi, beforeEach } from 'vitest'

const mockConstruct = vi.fn()

vi.mock('@/lib/payments/midtrans-callback', async () => {
  return {
    constructMidtransNotification: mockConstruct,
    verifyMidtransSignature: vi.fn(),
    buildMidtransSignature: vi.fn(),
    simulateMidtransNotification: vi.fn(),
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
  mockConstruct.mockReset()
})

describe('Midtrans callback route', () => {
  it('returns 200 on valid signature', async () => {
    mockConstruct.mockReturnValue({
      transaction_time: '2024-01-01 12:00:00',
      transaction_status: 'settlement',
      transaction_id: 'tx_1',
      status_message: 'Success',
      status_code: '200',
      signature_key: 'sig',
      payment_type: 'credit_card',
      order_id: 'ord_1',
      merchant_id: 'M001',
      gross_amount: '100000',
    })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/midtrans/callback', {
      method: 'POST',
      body: JSON.stringify({ order_id: 'ord_1' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(200)
  })

  it('returns 401 on bad signature', async () => {
    mockConstruct.mockImplementation(() => {
      throw new Error('Invalid signature')
    })
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/midtrans/callback', {
      method: 'POST',
      body: JSON.stringify({ order_id: 'ord_1' }),
    })
    const response = await POST(request as never)
    expect(response.status).toBe(401)
  })

  it('returns 400 on empty body', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/midtrans/callback', {
      method: 'POST',
      body: '',
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })

  it('returns 400 on invalid JSON', async () => {
    const { POST } = await import('./route')
    const request = new Request('http://localhost:3000/api/v1/payments/midtrans/callback', {
      method: 'POST',
      body: 'not json',
    })
    const response = await POST(request as never)
    expect(response.status).toBe(400)
  })
})
