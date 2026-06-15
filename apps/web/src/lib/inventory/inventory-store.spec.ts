import { describe, expect, it } from 'vitest'
import { createInventoryStore, getSku, getWarehouse, listAllSkus, listAllWarehouses, listAllStockLevels, appendEvent, nextSkuSequence } from './inventory-store'

describe('inventory-store', () => {
  it('createInventoryStore is fresh', () => {
    const s = createInventoryStore()
    expect(s.skus.size).toBe(0)
    expect(s.warehouses.size).toBe(0)
    expect(s.stockLevels.size).toBe(0)
    expect(s.transfers.size).toBe(0)
    expect(s.audits.size).toBe(0)
    expect(s.alerts.size).toBe(0)
    expect(s.events).toEqual([])
    expect(s.skuSequence).toBe(0)
  })
  it('appendEvent pushes and rotates', () => {
    const s = createInventoryStore()
    for (let i = 0; i < 1010; i++) appendEvent(s, 'e', { i })
    expect(s.events.length).toBe(1000)
    expect(s.events[0]!.payload['i']).toBe(10)
  })
  it('nextSkuSequence', () => {
    const s = createInventoryStore()
    expect(nextSkuSequence(s)).toBe(1)
    expect(nextSkuSequence(s)).toBe(2)
  })
  it('listAllX returns sorted empty arrays', () => {
    const s = createInventoryStore()
    expect(listAllSkus(s)).toEqual([])
    expect(listAllWarehouses(s)).toEqual([])
    expect(listAllStockLevels(s)).toEqual([])
  })
  it('getSku / getWarehouse undefined for missing', () => {
    const s = createInventoryStore()
    expect(getSku(s, 'x')).toBeUndefined()
    expect(getWarehouse(s, 'x')).toBeUndefined()
  })
})
