import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

vi.mock('@/lib/inventory/inventory-route-store', () => ({ getInventoryRouteStore: () => (globalThis as { __invStore__?: unknown }).__invStore__, setInventoryRouteStore: () => undefined, resetInventoryRouteStore: () => undefined }))

function fresh() { return { skus: new Map(), warehouses: new Map(), stockLevels: new Map(), transfers: new Map(), audits: new Map(), auditLines: new Map(), adjustments: new Map(), alerts: new Map(), alertRules: new Map(), movements: new Map(), skuSequence: 0, warehouseSequence: 0, stockLevelSequence: 0, transferSequence: 0, auditSequence: 0, auditLineSequence: 0, adjustmentSequence: 0, alertSequence: 0, alertRuleSequence: 0, movementSequence: 0, events: [] } }
function req(url: string, body?: unknown) { return new NextRequest(url, { method: body ? 'POST' : 'GET', body: body ? (JSON.stringify(body) as never) : null }) }

beforeEach(() => { ;(globalThis as { __invStore__?: unknown }).__invStore__ = fresh() })
afterEach(() => { delete (globalThis as { __invStore__?: unknown }).__invStore__ })

describe('transfers API', () => {
  it('GET empty', async () => {
    const res = await GET(req('http://x'))
    expect(res.status).toBe(200)
  })
  it('POST creates', async () => {
    const w = { id: 'w1', code: 'W1', name: 'W', type: 'own', status: 'active', address: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, contact: { name: 'O', email: 'a@b.co', phone: '1' }, capacityUnits: 10000, capacityUsed: 0, zones: [], isDefault: true, supportsReturns: false, supportsHazmat: false, supportsColdChain: false, operatingHours: { timezone: 'UTC', weekdays: '9-5' }, cutoffTime: '15:00', fulfillmentLeadTimeDays: 3, createdAt: '', updatedAt: '' }
    const w2 = { ...w, id: 'w2', code: 'W2', isDefault: false }
    const sk = { id: 's1', code: 'S1', barcode: '1', slug: 's', productId: 'p1', variantId: 'v1', productName: 'X', variantName: 'X', status: 'active', cost: 1, costCurrency: 'USD', price: 2, priceCurrency: 'USD', taxCategory: 'standard', minOrderQty: 1, maxOrderQty: 100, reorderPoint: 10, safetyStock: 5, maxStock: 1000, dimensions: { lengthMm: 1, widthMm: 1, heightMm: 1, weightGrams: 1 }, hazmat: false, temperatureControlled: false, countryOfOrigin: 'US', hsCode: '', createdAt: '', updatedAt: '' }
    const sl = { id: 'sl1', skuId: 's1', warehouseId: 'w1', onHand: 100, reserved: 0, committed: 0, inTransit: 0, available: 100, reorderPoint: 10, safetyStock: 5, maxStock: 1000, averageDailySales: 0, daysOfCover: 0, createdAt: '', updatedAt: '' }
    ;(globalThis as { __invStore__?: unknown }).__invStore__ = { ...fresh(), skus: new Map([['s1', sk]]), warehouses: new Map([['w1', w], ['w2', w2]]), stockLevels: new Map([['sl1', sl]]) }
    const res = await POST(req('http://x', { fromWarehouseId: 'w1', toWarehouseId: 'w2', reason: 'rebalance', lines: [{ skuId: 's1', skuCode: 'S1', quantity: 5, notes: '' }], notes: '', createdBy: 'u1' }))
    expect(res.status).toBe(201)
  })
  it('POST validates', async () => {
    const res = await POST(req('http://x', { fromWarehouseId: 'x', toWarehouseId: 'x' }))
    expect(res.status).toBe(400)
  })
})
