import { describe, expect, it, beforeEach } from 'vitest'
import { createInventoryStore } from './inventory-store'
import { adjustStock, commitStock, createAlertRule, createSku, createStockAudit, createStockTransfer, createWarehouse, deleteSku, deleteWarehouse, dispatchChannelForAlert, evaluateAndTrigger, getInventoryStats, ignoreAlert, listActiveAlerts, listAllAlerts, listAllAudits, listAllSkus, listAllTransfers, listAllWarehouses, releaseStock, reserveStock, resolveAlert, setWarehouseStatus, transitionAudit, transitionTransfer, updateSku, updateWarehouse, upsertStockLevel, acknowledgeAlert, markAlertOrdered, receiveTransferLine, addAuditLine, countAuditLine } from './inventory-service'
import { nowIso } from './inventory-helpers'
import type { CreateSkuInput, CreateWarehouseInput, InventoryStore } from './inventory-types'

const warehouseBase: CreateWarehouseInput = {
  code: 'W1', name: 'WH 1', type: 'own', status: 'active',
  address: { street1: '1', city: 'C', region: 'R', postalCode: '00000', countryCode: 'US', countryName: 'USA' },
  contact: { name: 'O', email: 'a@b.co', phone: '1' },
  capacityUnits: 1000, zones: [], isDefault: true, supportsReturns: false, supportsHazmat: false, supportsColdChain: false,
  operatingHours: { timezone: 'UTC', weekdays: '9-5' },
  cutoffTime: '15:00', fulfillmentLeadTimeDays: 3,
}

const skuBase: CreateSkuInput = {
  code: 'SKU-1', barcode: '1234567890123', slug: 'sku-1', productId: 'p1', variantId: 'v1', productName: 'P', variantName: 'V',
  status: 'active', cost: 10, costCurrency: 'USD', price: 20, priceCurrency: 'USD', taxCategory: 'standard',
  minOrderQty: 1, maxOrderQty: 100, reorderPoint: 10, safetyStock: 5, maxStock: 1000,
  dimensions: { lengthMm: 1, widthMm: 1, heightMm: 1, weightGrams: 1 },
  hazmat: false, temperatureControlled: false, countryOfOrigin: 'US', hsCode: '',
}

let s: InventoryStore
beforeEach(() => { s = createInventoryStore() })

describe('inventory service — warehouse', () => {
  it('create / update / set status / delete', () => {
    const w = createWarehouse(s, warehouseBase)
    expect(w.code).toBe('W1')
    expect(w.isDefault).toBe(true)
    expect(s.warehouses.size).toBe(1)
    const w2 = createWarehouse(s, { ...warehouseBase, code: 'W2', isDefault: false })
    expect(w2.isDefault).toBe(false)
    expect(w.isDefault).toBe(true)
    const updated = updateWarehouse(s, w.id, { name: 'New' })
    expect(updated.name).toBe('New')
    setWarehouseStatus(s, w.id, 'inactive')
    expect(s.warehouses.get(w.id)?.status).toBe('inactive')
  })
  it('validates', () => {
    expect(() => createWarehouse(s, { ...warehouseBase, code: '' })).toThrow()
    expect(() => createWarehouse(s, { ...warehouseBase, capacityUnits: -1 })).toThrow()
    expect(() => createWarehouse(s, { ...warehouseBase, type: 'bad' as never })).toThrow()
  })
  it('delete blocked with stock', () => {
    const w = createWarehouse(s, warehouseBase)
    const sku = createSku(s, skuBase)
    upsertStockLevel(s, sku.id, w.id, { onHand: 5 })
    expect(() => deleteWarehouse(s, w.id)).toThrow()
    upsertStockLevel(s, sku.id, w.id, { onHand: 0 })
    deleteWarehouse(s, w.id)
  })
})

describe('inventory service — sku', () => {
  it('create / update / delete', () => {
    const sk = createSku(s, skuBase)
    expect(sk.code).toBe('SKU-1')
    expect(() => createSku(s, skuBase)).toThrow()
    updateSku(s, sk.id, { price: 30 })
    expect(s.skus.get(sk.id)?.price).toBe(30)
    deleteSku(s, sk.id)
    expect(s.skus.size).toBe(0)
  })
  it('validates', () => {
    expect(() => createSku(s, { ...skuBase, code: '' })).toThrow()
    expect(() => createSku(s, { ...skuBase, cost: -1 })).toThrow()
    expect(() => createSku(s, { ...skuBase, maxOrderQty: 0 })).toThrow()
  })
  it('delete blocked with stock', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 5 })
    expect(() => deleteSku(s, sk.id)).toThrow()
  })
})

describe('inventory service — stock', () => {
  it('upsert / reserve / release / commit', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    const sl = upsertStockLevel(s, sk.id, w.id, { onHand: 100, reorderPoint: 10, safetyStock: 5, maxStock: 200 })
    expect(sl.available).toBe(100)
    reserveStock(s, sk.id, w.id, 30, 'r1', 'u1')
    expect(s.stockLevels.get(sl.id)!.available).toBe(70)
    releaseStock(s, sk.id, w.id, 10, 'r2', 'u1')
    expect(s.stockLevels.get(sl.id)!.available).toBe(80)
    commitStock(s, sk.id, w.id, 20, 'r3', 'u1')
    expect(s.stockLevels.get(sl.id)!.onHand).toBe(80)
  })
  it('reservation insufficient', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 5 })
    expect(() => reserveStock(s, sk.id, w.id, 100, 'r', 'u')).toThrow()
  })
  it('adjustStock', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 10 })
    adjustStock(s, sk.id, w.id, 5, 'manual', 'u1', 'r1', 'note')
    expect(s.stockLevels.values().next().value!.onHand).toBe(15)
    expect(() => adjustStock(s, sk.id, w.id, -100, 'manual', 'u1', 'r1', '')).toThrow()
  })
})

describe('inventory service — transfers', () => {
  it('create / transition / receive', () => {
    const w1 = createWarehouse(s, warehouseBase)
    const w2 = createWarehouse(s, { ...warehouseBase, code: 'W2', isDefault: false })
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w1.id, { onHand: 100 })
    const t = createStockTransfer(s, { fromWarehouseId: w1.id, toWarehouseId: w2.id, reason: 'rebalance', lines: [{ skuId: sk.id, skuCode: sk.code, quantity: 10, notes: '' }], notes: '', createdBy: 'u1' })
    expect(t.status).toBe('draft')
    transitionTransfer(s, t.id, 'pending', 'u1')
    transitionTransfer(s, t.id, 'in_transit', 'u1')
    expect(t.shippedAt).toBeDefined()
    const lineId = t.lines[0]!.id
    receiveTransferLine(s, t.id, lineId, 5)
    expect(t.status).toBe('partial')
    receiveTransferLine(s, t.id, lineId, 5)
    expect(t.status).toBe('received')
  })
  it('transfer invalid from/to', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    expect(() => createStockTransfer(s, { fromWarehouseId: w.id, toWarehouseId: w.id, reason: 'rebalance', lines: [{ skuId: sk.id, skuCode: sk.code, quantity: 1, notes: '' }], notes: '', createdBy: 'u1' })).toThrow()
  })
})

describe('inventory service — audits', () => {
  it('create / transition / add / count line', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 50 })
    const a = createStockAudit(s, { warehouseId: w.id, type: 'cycle', scheduledAt: nowIso(), notes: '', createdBy: 'u1' })
    expect(a.status).toBe('planned')
    transitionAudit(s, a.id, 'in_progress', 'u1')
    const line = addAuditLine(s, a.id, sk.id)
    expect(line.expectedQuantity).toBe(50)
    countAuditLine(s, a.id, line.id, 48, 'u1', 'shrinkage')
    expect(s.audits.get(a.id)!.totalDiscrepancies).toBe(1)
  })
})

describe('inventory service — alerts', () => {
  it('evaluate / acknowledge / ordered / resolve / ignore / dispatch', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 0 })
    const a = evaluateAndTrigger(s, sk.id, w.id)!
    expect(a.type).toBe('out_of_stock')
    expect(a.severity).toBe('critical')
    acknowledgeAlert(s, a.id, 'u1')
    markAlertOrdered(s, a.id, 50, 'PO-1')
    resolveAlert(s, a.id, { resolutionNotes: 'restocked' }, 'u1')
    expect(s.alerts.get(a.id)!.status).toBe('resolved')
  })
  it('dispatch / ignore / alert rule', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 0 })
    const a = evaluateAndTrigger(s, sk.id, w.id)!
    dispatchChannelForAlert(s, a.id, 'slack')
    expect(s.alerts.get(a.id)!.lastDispatchChannel).toBe('slack')
    const a2 = evaluateAndTrigger(s, sk.id, w.id)!
    ignoreAlert(s, a2.id, 'suppressed', 'u1')
    expect(s.alerts.get(a2.id)!.status).toBe('ignored')
    const rule = createAlertRule(s, { name: 'Low stock', skuId: sk.id, warehouseId: w.id, type: 'low_stock', threshold: 5, severity: 'warning', channels: ['email'], isActive: true, createdBy: 'u1' })
    expect(rule.channels).toEqual(['email'])
  })
  it('activeAlerts filter', () => {
    expect(listActiveAlerts(s)).toEqual([])
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 100 })
    expect(listActiveAlerts(s).length).toBe(0)
    upsertStockLevel(s, sk.id, w.id, { onHand: 0 })
    evaluateAndTrigger(s, sk.id, w.id)
    expect(listActiveAlerts(s).length).toBe(1)
  })
})

describe('inventory service — stats', () => {
  it('aggregates', () => {
    const w = createWarehouse(s, warehouseBase)
    const sk = createSku(s, skuBase)
    upsertStockLevel(s, sk.id, w.id, { onHand: 0 })
    evaluateAndTrigger(s, sk.id, w.id)
    const stats = getInventoryStats(s)
    expect(stats.totalSkus).toBe(1)
    expect(stats.totalWarehouses).toBe(1)
    expect(stats.totalValue).toBe(0)
  })
})

void listAllSkus; void listAllWarehouses; void listAllTransfers; void listAllAudits; void listAllAlerts
