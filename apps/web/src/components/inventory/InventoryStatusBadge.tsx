'use client'
import { badgeTone, alertSeverityToneMap, alertStatusToneMap, auditStatusToneMap, skuStatusToneMap, transferStatusToneMap, warehouseStatusToneMap } from './inventory-ui-helpers'
import type { AlertSeverity, AlertStatus, SkuStatus, StockAuditStatus, StockTransferStatus, WarehouseStatus } from '@/lib/inventory/inventory-types'

export function SkuStatusBadge({ status }: { status: SkuStatus }) {
  return <span data-testid="sku-status-badge" data-tone={skuStatusToneMap[status]} style={badgeTone(skuStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
}

export function WarehouseStatusBadge({ status }: { status: WarehouseStatus }) {
  return <span data-testid="warehouse-status-badge" data-tone={warehouseStatusToneMap[status]} style={badgeTone(warehouseStatusToneMap[status])}>{status.charAt(0).toUpperCase().replace('_', ' ') + status.slice(1).replace('_', ' ')}</span>
}

export function TransferStatusBadge({ status }: { status: StockTransferStatus }) {
  return <span data-testid="transfer-status-badge" data-tone={transferStatusToneMap[status]} style={badgeTone(transferStatusToneMap[status])}>{status.split('_').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')}</span>
}

export function AuditStatusBadge({ status }: { status: StockAuditStatus }) {
  return <span data-testid="audit-status-badge" data-tone={auditStatusToneMap[status]} style={badgeTone(auditStatusToneMap[status])}>{status.split('_').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')}</span>
}

export function AlertSeverityBadge({ severity }: { severity: AlertSeverity }) {
  return <span data-testid="alert-severity-badge" data-tone={alertSeverityToneMap[severity]} style={badgeTone(alertSeverityToneMap[severity])}>{severity.charAt(0).toUpperCase() + severity.slice(1)}</span>
}

export function AlertStatusBadge({ status }: { status: AlertStatus }) {
  return <span data-testid="alert-status-badge" data-tone={alertStatusToneMap[status]} style={badgeTone(alertStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1)}</span>
}
