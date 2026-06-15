import { describe, expect, it } from 'vitest'
import { INVENTORY_CONFIG, getInventoryConfig } from './inventory-config'

describe('inventory-config', () => {
  it('returns the config singleton from getInventoryConfig', () => {
    const cfg = getInventoryConfig()
    expect(cfg).toBe(INVENTORY_CONFIG)
  })
  it('contains all required prefix constants', () => {
    expect(INVENTORY_CONFIG.defaultSkuPrefix).toBe('SKU')
    expect(INVENTORY_CONFIG.defaultWarehousePrefix).toBe('WH')
    expect(INVENTORY_CONFIG.defaultZonePrefix).toBe('ZN')
    expect(INVENTORY_CONFIG.defaultTransferPrefix).toBe('TR')
    expect(INVENTORY_CONFIG.defaultAuditPrefix).toBe('AUD')
    expect(INVENTORY_CONFIG.defaultAdjustmentPrefix).toBe('ADJ')
    expect(INVENTORY_CONFIG.defaultAlertPrefix).toBe('LA')
    expect(INVENTORY_CONFIG.defaultAlertRulePrefix).toBe('AR')
    expect(INVENTORY_CONFIG.defaultMovementPrefix).toBe('MV')
  })
  it('contains reasonable defaults for stock thresholds', () => {
    expect(INVENTORY_CONFIG.defaultReorderPoint).toBe(10)
    expect(INVENTORY_CONFIG.defaultSafetyStock).toBe(5)
    expect(INVENTORY_CONFIG.defaultMaxStock).toBe(1000)
  })
  it('has feature flags enabled by default', () => {
    expect(INVENTORY_CONFIG.enableAutoAlert).toBe(true)
    expect(INVENTORY_CONFIG.enableAutoAudit).toBe(true)
    expect(INVENTORY_CONFIG.enableLowStockChecks).toBe(true)
  })
  it('has unique constraints enabled by default', () => {
    expect(INVENTORY_CONFIG.enforceSkuCodeUniqueness).toBe(true)
    expect(INVENTORY_CONFIG.enforceBarcodeUniqueness).toBe(true)
    expect(INVENTORY_CONFIG.enforceWarehouseCodeUniqueness).toBe(true)
  })
  it('has positive code lengths', () => {
    expect(INVENTORY_CONFIG.skuCodeLength).toBeGreaterThan(0)
    expect(INVENTORY_CONFIG.warehouseCodeLength).toBeGreaterThan(0)
    expect(INVENTORY_CONFIG.barcodeLength).toBe(13)
  })
  it('validators work', () => {
    expect(INVENTORY_CONFIG.isValidSkuStatus('active')).toBe(true)
    expect(INVENTORY_CONFIG.isValidSkuStatus('xx')).toBe(false)
    expect(INVENTORY_CONFIG.isValidWarehouseStatus('active')).toBe(true)
    expect(INVENTORY_CONFIG.isValidWarehouseType('own')).toBe(true)
    expect(INVENTORY_CONFIG.isValidTransferStatus('pending')).toBe(true)
    expect(INVENTORY_CONFIG.isValidAuditStatus('planned')).toBe(true)
    expect(INVENTORY_CONFIG.isValidAuditType('cycle')).toBe(true)
    expect(INVENTORY_CONFIG.isValidAlertSeverity('critical')).toBe(true)
    expect(INVENTORY_CONFIG.isValidAlertStatus('active')).toBe(true)
    expect(INVENTORY_CONFIG.isValidAlertChannel('email')).toBe(true)
  })
})
