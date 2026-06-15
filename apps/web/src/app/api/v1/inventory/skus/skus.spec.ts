import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

vi.mock('@/lib/inventory/inventory-route-store', () => ({ getInventoryRouteStore: () => (globalThis as { __invStore__?: unknown }).__invStore__, setInventoryRouteStore: () => undefined, resetInventoryRouteStore: () => undefined }))

function fresh() { return { skus: new Map(), warehouses: new Map(), stockLevels: new Map(), transfers: new Map(), audits: new Map(), auditLines: new Map(), adjustments: new Map(), alerts: new Map(), alertRules: new Map(), movements: new Map(), skuSequence: 0, warehouseSequence: 0, stockLevelSequence: 0, transferSequence: 0, auditSequence: 0, auditLineSequence: 0, adjustmentSequence: 0, alertSequence: 0, alertRuleSequence: 0, movementSequence: 0, events: [] } }
function req(url: string, body?: unknown) { return new NextRequest(url, { method: body ? 'POST' : 'GET', body: body ? (JSON.stringify(body) as never) : null }) }

beforeEach(() => { ;(globalThis as { __invStore__?: unknown }).__invStore__ = fresh() })
afterEach(() => { delete (globalThis as { __invStore__?: unknown }).__invStore__ })

describe('skus API', () => {
  it('GET empty', async () => {
    const res = await GET(req('http://x'))
    expect(res.status).toBe(200)
  })
  it('POST creates', async () => {
    const res = await POST(req('http://x', { code: 'S1', barcode: '1', slug: 's', productId: 'p', variantId: 'v', productName: 'P', variantName: 'V', status: 'active', cost: 1, costCurrency: 'USD', price: 2, priceCurrency: 'USD', taxCategory: 'standard', minOrderQty: 1, maxOrderQty: 100, reorderPoint: 10, safetyStock: 5, maxStock: 1000, dimensions: { lengthMm: 1, widthMm: 1, heightMm: 1, weightGrams: 1 }, hazmat: false, temperatureControlled: false, countryOfOrigin: 'US', hsCode: '' }))
    expect(res.status).toBe(201)
  })
  it('POST validates', async () => {
    const res = await POST(req('http://x', { code: '' }))
    expect(res.status).toBe(400)
  })
})
