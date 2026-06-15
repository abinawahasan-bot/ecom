import type { InventoryStore } from './inventory-types'

export function createInventoryStore(): InventoryStore {
  return {
    skus: new Map(),
    warehouses: new Map(),
    stockLevels: new Map(),
    transfers: new Map(),
    audits: new Map(),
    auditLines: new Map(),
    adjustments: new Map(),
    alerts: new Map(),
    alertRules: new Map(),
    movements: new Map(),
    skuSequence: 0,
    warehouseSequence: 0,
    stockLevelSequence: 0,
    transferSequence: 0,
    auditSequence: 0,
    auditLineSequence: 0,
    adjustmentSequence: 0,
    alertSequence: 0,
    alertRuleSequence: 0,
    movementSequence: 0,
    events: [],
  }
}

export function getSku(store: InventoryStore, id: string) { return store.skus.get(id) }
export function getWarehouse(store: InventoryStore, id: string) { return store.warehouses.get(id) }
export function getStockLevel(store: InventoryStore, id: string) { return store.stockLevels.get(id) }
export function getTransfer(store: InventoryStore, id: string) { return store.transfers.get(id) }
export function getAudit(store: InventoryStore, id: string) { return store.audits.get(id) }
export function getAuditLine(store: InventoryStore, id: string) { return store.auditLines.get(id) }
export function getAlert(store: InventoryStore, id: string) { return store.alerts.get(id) }
export function getAlertRule(store: InventoryStore, id: string) { return store.alertRules.get(id) }
export function getMovement(store: InventoryStore, id: string) { return store.movements.get(id) }
export function getAdjustment(store: InventoryStore, id: string) { return store.adjustments.get(id) }

export function listAllSkus(store: InventoryStore) { return Array.from(store.skus.values()).sort((a, b) => a.code.localeCompare(b.code)) }
export function listAllWarehouses(store: InventoryStore) { return Array.from(store.warehouses.values()).sort((a, b) => a.code.localeCompare(b.code)) }
export function listAllStockLevels(store: InventoryStore) { return Array.from(store.stockLevels.values()) }
export function listAllTransfers(store: InventoryStore) { return Array.from(store.transfers.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }
export function listAllAudits(store: InventoryStore) { return Array.from(store.audits.values()).sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt)) }
export function listAllAuditLines(store: InventoryStore) { return Array.from(store.auditLines.values()) }
export function listAllAlerts(store: InventoryStore) { return Array.from(store.alerts.values()).sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt)) }
export function listAllAlertRules(store: InventoryStore) { return Array.from(store.alertRules.values()) }
export function listAllMovements(store: InventoryStore) { return Array.from(store.movements.values()).sort((a, b) => b.occurredAt.localeCompare(a.occurredAt)) }
export function listAllAdjustments(store: InventoryStore) { return Array.from(store.adjustments.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt)) }

export function listSkusByStatus(store: InventoryStore, status: string) { return listAllSkus(store).filter((s) => s.status === status) }
export function listWarehousesByStatus(store: InventoryStore, status: string) { return listAllWarehouses(store).filter((w) => w.status === status) }
export function listWarehousesByType(store: InventoryStore, type: string) { return listAllWarehouses(store).filter((w) => w.type === type) }
export function listTransfersByStatus(store: InventoryStore, status: string) { return listAllTransfers(store).filter((t) => t.status === status) }
export function listAuditsByStatus(store: InventoryStore, status: string) { return listAllAudits(store).filter((a) => a.status === status) }
export function listAlertsByStatus(store: InventoryStore, status: string) { return listAllAlerts(store).filter((a) => a.status === status) }
export function listAlertsBySeverity(store: InventoryStore, severity: string) { return listAllAlerts(store).filter((a) => a.severity === severity) }
export function listAuditLinesForAudit(store: InventoryStore, auditId: string) { return listAllAuditLines(store).filter((l) => l.auditId === auditId) }
export function listStockLevelsForSku(store: InventoryStore, skuId: string) { return listAllStockLevels(store).filter((s) => s.skuId === skuId) }
export function listStockLevelsForWarehouse(store: InventoryStore, warehouseId: string) { return listAllStockLevels(store).filter((s) => s.warehouseId === warehouseId) }
export function listMovementsForSku(store: InventoryStore, skuId: string) { return listAllMovements(store).filter((m) => m.skuId === skuId) }
export function listMovementsForWarehouse(store: InventoryStore, warehouseId: string) { return listAllMovements(store).filter((m) => m.warehouseId === warehouseId) }
export function listAlertsForSku(store: InventoryStore, skuId: string) { return listAllAlerts(store).filter((a) => a.skuId === skuId) }
export function listActiveAlerts(store: InventoryStore) { return listAllAlerts(store).filter((a) => a.status === 'active' || a.status === 'acknowledged' || a.status === 'ordered') }

export function appendEvent(store: InventoryStore, type: string, payload: Record<string, string | number | boolean | null>): void {
  store.events.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, type, payload, occurredAt: new Date().toISOString() })
  if (store.events.length > 1000) store.events.splice(0, store.events.length - 1000)
}

export function appendAudit(store: InventoryStore, action: string, payload: Record<string, string | number | boolean | null>): void { appendEvent(store, action, payload) }

export function nextSkuSequence(store: InventoryStore): number { store.skuSequence += 1; return store.skuSequence }
export function nextWarehouseSequence(store: InventoryStore): number { store.warehouseSequence += 1; return store.warehouseSequence }
export function nextStockLevelSequence(store: InventoryStore): number { store.stockLevelSequence += 1; return store.stockLevelSequence }
export function nextTransferSequence(store: InventoryStore): number { store.transferSequence += 1; return store.transferSequence }
export function nextAuditSequence(store: InventoryStore): number { store.auditSequence += 1; return store.auditSequence }
export function nextAuditLineSequence(store: InventoryStore): number { store.auditLineSequence += 1; return store.auditLineSequence }
export function nextAlertSequence(store: InventoryStore): number { store.alertSequence += 1; return store.alertSequence }
export function nextAlertRuleSequence(store: InventoryStore): number { store.alertRuleSequence += 1; return store.alertRuleSequence }
export function nextMovementSequence(store: InventoryStore): number { store.movementSequence += 1; return store.movementSequence }
