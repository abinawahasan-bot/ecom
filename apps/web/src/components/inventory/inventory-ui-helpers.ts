import type { AlertSeverity, AlertStatus, SkuStatus, StockAuditStatus, StockTransferStatus, WarehouseStatus } from '@/lib/inventory/inventory-types'

export const skuStatusToneMap: Record<SkuStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  active: 'success',
  inactive: 'neutral',
  draft: 'warning',
  discontinued: 'danger',
  archived: 'neutral',
}

export const warehouseStatusToneMap: Record<WarehouseStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  active: 'success',
  inactive: 'neutral',
  maintenance: 'warning',
  closed: 'danger',
  suspended: 'danger',
}

export const transferStatusToneMap: Record<StockTransferStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  draft: 'neutral',
  pending: 'primary',
  in_transit: 'primary',
  received: 'success',
  partial: 'warning',
  cancelled: 'danger',
  rejected: 'danger',
}

export const auditStatusToneMap: Record<StockAuditStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  planned: 'neutral',
  in_progress: 'primary',
  completed: 'success',
  cancelled: 'danger',
  on_hold: 'warning',
}

export const alertSeverityToneMap: Record<AlertSeverity, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  info: 'primary',
  warning: 'warning',
  critical: 'danger',
  urgent: 'danger',
}

export const alertStatusToneMap: Record<AlertStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  active: 'danger',
  acknowledged: 'warning',
  ordered: 'primary',
  resolved: 'success',
  ignored: 'neutral',
  expired: 'neutral',
}

export function badgeTone(tone: string) {
  const map: Record<string, { bg: string; fg: string }> = {
    success: { bg: '#dcfce7', fg: '#166534' },
    warning: { bg: '#fef3c7', fg: '#92400e' },
    danger: { bg: '#fee2e2', fg: '#991b1b' },
    primary: { bg: '#dbeafe', fg: '#1e40af' },
    neutral: { bg: '#e5e7eb', fg: '#374151' },
  }
  const v = map[tone] ?? map['neutral']!
  return { background: v.bg, color: v.fg, padding: '2px 8px', borderRadius: 12, fontSize: 12, fontWeight: 600, display: 'inline-block' } as const
}

export function computeStockHealth(available: number, reorderPoint: number, safetyStock: number) {
  if (available <= 0) return { tone: 'danger' as const, label: 'Out of stock' }
  if (available <= safetyStock) return { tone: 'danger' as const, label: 'Below safety' }
  if (available <= reorderPoint) return { tone: 'warning' as const, label: 'Below reorder' }
  return { tone: 'success' as const, label: 'Healthy' }
}

export function formatCurrency(value: number, currency: string) {
  return `${value.toFixed(2)} ${currency}`
}

export function formatTimestamp(iso?: string) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleString() } catch { return iso }
}
