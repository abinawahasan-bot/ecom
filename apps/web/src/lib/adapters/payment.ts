export type PaymentIntent = {
  id: string
  amount: number
  currency: string
  status: 'requires_payment_method' | 'requires_confirmation' | 'succeeded' | 'failed' | 'cancelled'
  clientSecret: string
  createdAt: string
  metadata: Record<string, string>
}

export type PaymentMethod = {
  id: string
  type: 'card' | 'paypal' | 'apple_pay' | 'google_pay'
  card?: { brand: string; last4: string; expMonth: number; expYear: number }
}

export type Refund = {
  id: string
  paymentIntentId: string
  amount: number
  status: 'pending' | 'succeeded' | 'failed'
  reason: string
  createdAt: string
}

const INTENT_KEY = 'meridian.payment.intents.v1'
const REFUND_KEY = 'meridian.payment.refunds.v1'

function makeId(prefix: string): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}_${Date.now().toString(36)}`
}

function readIntents(): PaymentIntent[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(INTENT_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeIntents(intents: PaymentIntent[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(INTENT_KEY, JSON.stringify(intents))
}

function readRefunds(): Refund[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(REFUND_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeRefunds(refunds: Refund[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(REFUND_KEY, JSON.stringify(refunds))
}

const TEST_CARDS = [
  { number: '4242424242424242', brand: 'visa', label: 'Success' },
  { number: '4000000000000002', brand: 'visa', label: 'Card Declined' },
  { number: '4000000000009995', brand: 'visa', label: 'Insufficient Funds' },
  { number: '5555555555554444', brand: 'mastercard', label: 'Success' },
  { number: '378282246310005', brand: 'amex', label: 'Success' },
]

export const paymentAdapter = {
  testCards: () => TEST_CARDS,

  async createIntent(input: { amount: number; currency: string; metadata?: Record<string, string> }): Promise<PaymentIntent> {
    const intent: PaymentIntent = {
      id: makeId('pi'),
      amount: input.amount,
      currency: input.currency,
      status: 'requires_payment_method',
      clientSecret: `${makeId('cs')}_secret_${Math.random().toString(36).slice(2)}`,
      createdAt: new Date().toISOString(),
      metadata: input.metadata ?? {},
    }
    const intents = readIntents()
    intents.push(intent)
    writeIntents(intents)
    return intent
  },

  async confirmIntent(intentId: string, paymentMethod: PaymentMethod): Promise<PaymentIntent> {
    const intents = readIntents()
    const intent = intents.find((i) => i.id === intentId)
    if (!intent) throw new Error('Payment intent not found')
    if (paymentMethod.card?.last4 === '0002') {
      intent.status = 'failed'
    } else {
      intent.status = 'succeeded'
    }
    writeIntents(intents)
    return intent
  },

  async cancelIntent(intentId: string): Promise<PaymentIntent> {
    const intents = readIntents()
    const intent = intents.find((i) => i.id === intentId)
    if (!intent) throw new Error('Payment intent not found')
    intent.status = 'cancelled'
    writeIntents(intents)
    return intent
  },

  async getIntent(intentId: string): Promise<PaymentIntent | null> {
    return readIntents().find((i) => i.id === intentId) ?? null
  },

  async listIntents(): Promise<PaymentIntent[]> {
    return readIntents()
  },

  async refund(input: { paymentIntentId: string; amount: number; reason: string }): Promise<Refund> {
    const refund: Refund = {
      id: makeId('re'),
      paymentIntentId: input.paymentIntentId,
      amount: input.amount,
      status: 'pending',
      reason: input.reason,
      createdAt: new Date().toISOString(),
    }
    setTimeout(() => {
      const refunds = readRefunds()
      const r = refunds.find((x) => x.id === refund.id)
      if (r) {
        r.status = 'succeeded'
        writeRefunds(refunds)
      }
    }, 1000)
    const refunds = readRefunds()
    refunds.push(refund)
    writeRefunds(refunds)
    return refund
  },

  async listRefunds(): Promise<Refund[]> {
    return readRefunds()
  },

  formatAmount(amount: number, currency: string): string {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: currency.toUpperCase() }).format(amount / 100)
  },
}
