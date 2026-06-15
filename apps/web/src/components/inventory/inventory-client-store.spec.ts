import { describe, expect, it, beforeEach } from 'vitest'
import { createInventoryClientStore, getInventoryStatsView, listAlertViews, listAuditViews, listSkuViews, listStockLevelViews, listTransferViews, listWarehouseViews, acknowledgeAlertAction, addAuditLineAction, adjustStockAction, createAuditAction, createSkuAction, createTransferAction, createWarehouseAction, deleteSkuAction, deleteWarehouseAction, markAlertOrderedAction, receiveTransferLineAction, releaseStockAction, reserveStockAction, resolveAlertAction, ignoreAlertAction, setWarehouseStatusAction, transitionAuditAction, transitionTransferAction, updateSkuAction, updateWarehouseAction, upsertStockLevelAction } from './inventory-client-store'

const warehouseInput = {
  code: 'W1', name: 'WH 1', type: 'own' as const, status: 'active' as const,
  address: { street1: '1', city: 'C', region: 'R', postalCode: '00000', countryCode: 'US', countryName: 'USA' },
  contact: { name: 'O', email: 'a@b.co', phone: '1' },
  capacityUnits: 100, zones: [], isDefault: true, supportsReturns: false, supportsHazmat: false, supportsColdChain: false,
  operatingHours: { timezone: 'UTC', weekdays: '9-5' }, cutoffTime: '15:00', fulfillmentLeadTimeDays: 3,
}
const skuInput = {
  code: 'S1', barcode: '1', slug: 's1', productId: 'p1', variantId: 'v1', productName: 'P1', variantName: 'V1', status: 'active' as const,
  cost: 1, costCurrency: 'USD', price: 2, priceCurrency: 'USD', taxCategory: 'standard',
  minOrderQty: 1, maxOrderQty: 100, reorderPoint: 10, safetyStock: 5, maxStock: 1000,
  dimensions: { lengthMm: 1, widthMm: 1, heightMm: 1, weightGrams: 1 },
  hazmat: false, temperatureControlled: false, countryOfOrigin: 'US', hsCode: '',
}

let c: ReturnType<typeof createInventoryClientStore>

beforeEach(() => { c = createInventoryClientStore() })

describe('inventory client store - views', () => {
  it('starts empty', () => {
    const s = c.getState()
    expect(s.query).toBe('')
    expect(s.statusFilter).toBe('all')
  })

  it('create warehouse adds view', () => {
    const w = createWarehouseAction(c, warehouseInput)
    expect(listWarehouseViews(c).find((x) => x.id === w.id)).toBeTruthy()
  })

  it('create sku adds view', () => {
    const k = createSkuAction(c, skuInput)
    expect(listSkuViews(c).find((x) => x.id === k.id)).toBeTruthy()
  })

  it('set warehouse status updates view', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const updated = setWarehouseStatusAction(c, w.id, 'inactive')
    expect(updated.status).toBe('inactive')
  })

  it('update warehouse patches view', () => {
    const w = createWarehouseAction(c, warehouseInput)
    updateWarehouseAction(c, w.id, { name: 'New' })
    expect(listWarehouseViews(c).find((x) => x.id === w.id)?.name).toBe('New')
  })

  it('delete warehouse removes view', () => {
    const w = createWarehouseAction(c, warehouseInput)
    deleteWarehouseAction(c, w.id)
    expect(listWarehouseViews(c).find((x) => x.id === w.id)).toBeFalsy()
  })

  it('update and delete sku', () => {
    const k = createSkuAction(c, skuInput)
    updateSkuAction(c, k.id, { price: 9 })
    expect(c.store.skus.get(k.id)?.price).toBe(9)
    deleteSkuAction(c, k.id)
    expect(c.store.skus.has(k.id)).toBe(false)
  })

  it('upsert stock level', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    const l = upsertStockLevelAction(c, k.id, w.id, { onHand: 100 })
    expect(l.onHand).toBe(100)
  })

  it('adjust stock updates', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    const l = upsertStockLevelAction(c, k.id, w.id, { onHand: 100 })
    adjustStockAction(c, l.id, -10, 'damaged')
    expect(c.store.stockLevels.get(l.id)?.onHand).toBe(90)
  })

  it('reserve and release', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    const l = upsertStockLevelAction(c, k.id, w.id, { onHand: 100 })
    reserveStockAction(c, l.id, 20)
    expect(c.store.stockLevels.get(l.id)?.reserved).toBe(20)
    releaseStockAction(c, l.id, 5)
    expect(c.store.stockLevels.get(l.id)?.reserved).toBe(15)
  })

  it('create transfer', () => {
    const w1 = createWarehouseAction(c, { ...warehouseInput, code: 'W1', isDefault: true })
    const w2 = createWarehouseAction(c, { ...warehouseInput, code: 'W2', isDefault: false })
    const k = createSkuAction(c, skuInput)
    upsertStockLevelAction(c, k.id, w1.id, { onHand: 100 })
    const t = createTransferAction(c, { fromWarehouseId: w1.id, toWarehouseId: w2.id, reason: 'rebalance', lines: [{ skuId: k.id, skuCode: 'S1', quantity: 5, notes: '' }], notes: '', createdBy: 'u1' })
    expect(t.totalUnits).toBe(5)
    expect(listTransferViews(c).length).toBe(1)
  })

  it('transition transfer', () => {
    const w1 = createWarehouseAction(c, { ...warehouseInput, code: 'W1', isDefault: true })
    const w2 = createWarehouseAction(c, { ...warehouseInput, code: 'W2', isDefault: false })
    const k = createSkuAction(c, skuInput)
    upsertStockLevelAction(c, k.id, w1.id, { onHand: 100 })
    const t = createTransferAction(c, { fromWarehouseId: w1.id, toWarehouseId: w2.id, reason: 'rebalance', lines: [{ skuId: k.id, skuCode: 'S1', quantity: 5, notes: '' }], notes: '', createdBy: 'u1' })
    const next = transitionTransferAction(c, t.id, 'pending')
    expect(next.status).toBe('pending')
  })

  it('receive transfer line', () => {
    const w1 = createWarehouseAction(c, { ...warehouseInput, code: 'W1', isDefault: true })
    const w2 = createWarehouseAction(c, { ...warehouseInput, code: 'W2', isDefault: false })
    const k = createSkuAction(c, skuInput)
    upsertStockLevelAction(c, k.id, w1.id, { onHand: 100 })
    const t = createTransferAction(c, { fromWarehouseId: w1.id, toWarehouseId: w2.id, reason: 'rebalance', lines: [{ skuId: k.id, skuCode: 'S1', quantity: 5, notes: '' }], notes: '', createdBy: 'u1' })
    transitionTransferAction(c, t.id, 'pending')
    const t2 = transitionTransferAction(c, t.id, 'in_transit')
    const lineId = t2.lines[0]!.id
    const r = receiveTransferLineAction(c, t.id, lineId, 5)
    expect(r.lines[0]!.receivedQuantity).toBe(5)
  })

  it('create audit', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const a = createAuditAction(c, { warehouseId: w.id, type: 'cycle', scheduledAt: new Date().toISOString(), notes: '', createdBy: 'u1' })
    expect(a.warehouseId).toBe(w.id)
  })

  it('transition audit', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const a = createAuditAction(c, { warehouseId: w.id, type: 'cycle', scheduledAt: new Date().toISOString(), notes: '', createdBy: 'u1' })
    const next = transitionAuditAction(c, a.id, 'in_progress')
    expect(next.status).toBe('in_progress')
  })

  it('add audit line', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    const a = createAuditAction(c, { warehouseId: w.id, type: 'cycle', scheduledAt: new Date().toISOString(), notes: '', createdBy: 'u1' })
    transitionAuditAction(c, a.id, 'in_progress')
    addAuditLineAction(c, a.id, k.id)
    expect(c.store.auditLines.size).toBe(1)
  })

  it('list stock level views filters', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    upsertStockLevelAction(c, k.id, w.id, { onHand: 50 })
    expect(listStockLevelViews(c).length).toBe(1)
  })

  it('list alert views', () => {
    expect(Array.isArray(listAlertViews(c))).toBe(true)
  })

  it('list audit views', () => {
    expect(Array.isArray(listAuditViews(c))).toBe(true)
  })

  it('get stats view', () => {
    const stats = getInventoryStatsView(c)
    expect(stats.totalSkus).toBe(0)
  })

  it('reset', () => {
    const s = c.getState()
    s.setQuery('x')
    s.reset()
    expect(c.getState().query).toBe('')
  })

  it('alert actions can be called', () => {
    const w = createWarehouseAction(c, warehouseInput)
    const k = createSkuAction(c, skuInput)
    const l = upsertStockLevelAction(c, k.id, w.id, { onHand: 0 })
    const al = c.store.alerts.values().next().value
    if (al) {
      const ackd = acknowledgeAlertAction(c, al.id, 'u1')
      expect(ackd.status).toBe('acknowledged')
      markAlertOrderedAction(c, al.id, 50, 'PO-1')
      resolveAlertAction(c, al.id, 'u2', 'done')
      ignoreAlertAction(c, al.id, 'u3', 'skip')
    }
    void l
  })
})
