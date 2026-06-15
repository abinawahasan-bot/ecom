import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

vi.mock('@/lib/finance/finance-route-store', () => ({ getFinanceStore: () => (globalThis as { __financeStore__?: unknown }).__financeStore__, setFinanceStore: () => undefined, resetFinanceStore: () => undefined }))

function fresh() { return { transactions: new Map(), invoices: new Map(), payouts: new Map(), taxRates: new Map(), refunds: new Map(), ledger: new Map(), transactionSequence: 0, invoiceSequence: 0, payoutSequence: 0, refundSequence: 0, ledgerSequence: 0, events: [] } }
function req(url: string, body?: unknown) { return new NextRequest(url, { method: body ? 'POST' : 'GET', body: body ? (JSON.stringify(body) as never) : null }) }

beforeEach(() => { ;(globalThis as { __financeStore__?: unknown }).__financeStore__ = fresh() })
afterEach(() => { delete (globalThis as { __financeStore__?: unknown }).__financeStore__ })

describe('finance transactions API', () => {
  it('GET empty', async () => {
    const res = await GET(req('http://x'))
    expect(res.status).toBe(200)
  })
  it('POST creates', async () => {
    const res = await POST(req('http://x', { type: 'sale', amount: { amount: 100, currency: 'USD', amountInBaseCurrency: 100, exchangeRate: 1 }, customerId: 'c1', paymentMethod: { type: 'card' }, processor: 'stripe', description: 'sale' }))
    expect(res.status).toBe(201)
  })
  it('POST 400 on bad input', async () => {
    const res = await POST(req('http://x', { type: 'foo' }))
    expect(res.status).toBe(400)
  })
  it('GET filters', async () => {
    await GET(req('http://x?status=pending'))
    await GET(req('http://x?type=sale'))
  })
})
