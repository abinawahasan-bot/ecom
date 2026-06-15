import { INVENTORY_CONFIG } from './inventory-config'
import { ConflictError, NotFoundError } from './inventory-errors'
import type { AlertChannel, AlertSeverity, AlertStatus, SkuStatus, StockAuditStatus, StockAuditType, StockTransferStatus, WarehouseStatus, WarehouseType } from './inventory-types'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }

export function isValidSkuStatus(s: string): s is SkuStatus { return INVENTORY_CONFIG.isValidSkuStatus(s) }
export function isValidWarehouseStatus(s: string): s is WarehouseStatus { return INVENTORY_CONFIG.isValidWarehouseStatus(s) }
export function isValidWarehouseType(t: string): t is WarehouseType { return INVENTORY_CONFIG.isValidWarehouseType(t) }
export function isValidTransferStatus(s: string): s is StockTransferStatus { return INVENTORY_CONFIG.isValidTransferStatus(s) }
export function isValidAuditStatus(s: string): s is StockAuditStatus { return INVENTORY_CONFIG.isValidAuditStatus(s) }
export function isValidAuditType(t: string): t is StockAuditType { return INVENTORY_CONFIG.isValidAuditType(t) }
export function isValidAlertSeverity(s: string): s is AlertSeverity { return INVENTORY_CONFIG.isValidAlertSeverity(s) }
export function isValidAlertStatus(s: string): s is AlertStatus { return INVENTORY_CONFIG.isValidAlertStatus(s) }
export function isValidAlertChannel(c: string): c is AlertChannel { return INVENTORY_CONFIG.isValidAlertChannel(c) }

export function isWarehouseStatusTransitionAllowed(from: WarehouseStatus, to: WarehouseStatus): boolean {
  const map: Record<WarehouseStatus, WarehouseStatus[]> = {
    active: ['inactive', 'maintenance', 'closed', 'suspended'],
    inactive: ['active', 'maintenance', 'closed'],
    maintenance: ['active', 'inactive', 'closed'],
    suspended: ['active', 'inactive', 'closed'],
    closed: [],
  }
  return map[from].includes(to)
}

export function isTransferStatusTransitionAllowed(from: StockTransferStatus, to: StockTransferStatus): boolean {
  const map: Record<StockTransferStatus, StockTransferStatus[]> = {
    draft: ['pending', 'cancelled'],
    pending: ['in_transit', 'cancelled', 'draft'],
    in_transit: ['received', 'partial', 'cancelled', 'rejected'],
    partial: ['received', 'cancelled'],
    received: [],
    cancelled: [],
    rejected: ['pending', 'draft'],
  }
  return map[from].includes(to)
}

export function isAuditStatusTransitionAllowed(from: StockAuditStatus, to: StockAuditStatus): boolean {
  const map: Record<StockAuditStatus, StockAuditStatus[]> = {
    planned: ['in_progress', 'cancelled', 'on_hold'],
    in_progress: ['completed', 'cancelled', 'on_hold'],
    on_hold: ['planned', 'in_progress', 'cancelled'],
    completed: [],
    cancelled: [],
  }
  return map[from].includes(to)
}

export function isAlertStatusTransitionAllowed(from: AlertStatus, to: AlertStatus): boolean {
  const map: Record<AlertStatus, AlertStatus[]> = {
    active: ['acknowledged', 'ordered', 'resolved', 'ignored', 'expired'],
    acknowledged: ['ordered', 'resolved', 'ignored', 'expired'],
    ordered: ['resolved', 'ignored', 'expired'],
    resolved: [],
    ignored: [],
    expired: ['acknowledged', 'resolved', 'ignored'],
  }
  return map[from].includes(to)
}

export function computeAlertSeverity(currentQty: number, threshold: number, type: string): AlertSeverity {
  if (type === 'out_of_stock' || type === 'stockout') return currentQty <= 0 ? 'critical' : 'urgent'
  if (currentQty <= 0) return 'critical'
  if (currentQty <= threshold * 0.5) return 'critical'
  if (currentQty <= threshold) return 'warning'
  return 'info'
}

export function assertFound<T>(value: T | undefined, resource: string, id: string): T {
  if (value === undefined) throw new NotFoundError(resource, id)
  return value
}

export function assertUnique<T>(arr: T[], predicate: (t: T) => boolean, message: string): void {
  if (arr.some(predicate)) throw new ConflictError(message)
}
