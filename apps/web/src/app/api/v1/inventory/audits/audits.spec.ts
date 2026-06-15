import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { NextRequest } from 'next/server'
import { GET, POST } from './route'

vi.mock('@/lib/inventory/inventory-route-store', () => ({ getInventoryRouteStore: () => (globalThis as { __invStore__?: unknown }).__invStore__, setInventoryRouteStore: () => undefined, resetInventoryRouteStore: () => undefined }))

function fresh() { return { skus: new Map(), warehouses: new Map(), stockLevels: new Map(), transfers: new Map(), audits: new Map(), auditLines: new Map(), adjustments: new Map(), alerts: new Map(), alertRules: new Map(), movements: new Map(), skuSequence: 0, warehouseSequence: 0, stockLevelSequence: 0, transferSequence: 0, auditSequence: 0, auditLineSequence: 0, adjustmentSequence: 0, alertSequence: 0, alertRuleSequence: 0, movementSequence: 0, events: [] } }
function req(url: string, body?: unknown) { return new NextRequest(url, { method: body ? 'POST' : 'GET', body: body ? (JSON.stringify(body) as never) : null }) }

beforeEach(() => { ;(globalThis as { __invStore__?: unknown }).__invStore__ = fresh() })
afterEach(() => { delete (globalThis as { __invStore__?: unknown }).__invStore__ })

describe('audits API', () => {
  it('GET empty', async () => {
    const res = await GET(req('http://x'))
    expect(res.status).toBe(200)
  })
  it('POST creates', async () => {
    const w = { id: 'w1', code: 'W1', name: 'W', type: 'own', status: 'active', address: { street1: '1', city: 'C', region: 'R', postalCode: '0', countryCode: 'US', countryName: 'US' }, contact: { name: 'O', email: 'a@b.co', phone: '1' }, capacityUnits: 100, capacityUsed: 0, zones: [], isDefault: true, supportsReturns: false, supportsHazmat: false, supportsColdChain: false, operatingHours: { timezone: 'UTC', weekdays: '9-5' }, cutoffTime: '15:00', fulfillmentLeadTimeDays: 3, createdAt: '', updatedAt: '' }
    ;(globalThis as { __invStore__?: unknown }).__invStore__ = { ...fresh(), warehouses: new Map([['w1', w]]) }
    const res = await POST(req('http://x', { warehouseId: 'w1', type: 'cycle', scheduledAt: new Date().toISOString(), notes: '', createdBy: 'u1' }))
    expect(res.status).toBe(201)
  })
})
