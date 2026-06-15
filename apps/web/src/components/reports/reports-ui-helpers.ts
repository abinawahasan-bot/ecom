import type { ReportCategory, ReportFormat, ReportRunStatus, ReportStatus } from '@/lib/reports/reports-types'

export const reportStatusToneMap: Record<ReportStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  draft: 'neutral',
  scheduled: 'primary',
  running: 'warning',
  completed: 'success',
  failed: 'danger',
  archived: 'neutral',
}

export const reportRunStatusToneMap: Record<ReportRunStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  queued: 'neutral',
  running: 'primary',
  succeeded: 'success',
  failed: 'danger',
  cancelled: 'warning',
}

export const reportCategoryLabels: Record<ReportCategory, string> = {
  sales: 'Sales',
  inventory: 'Inventory',
  customers: 'Customers',
  marketing: 'Marketing',
  finance: 'Finance',
  operations: 'Operations',
  products: 'Products',
  cohorts: 'Cohorts',
  custom: 'Custom',
}

export const reportFormatLabels: Record<ReportFormat, string> = {
  csv: 'CSV',
  pdf: 'PDF',
  xlsx: 'Excel',
  json: 'JSON',
  html: 'HTML',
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

export function formatTimestamp(iso?: string) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleString() } catch { return iso }
}

export function formatDuration(ms: number) {
  if (ms < 1000) return `${ms}ms`
  if (ms < 60000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.floor(ms / 60000)}m ${Math.floor((ms % 60000) / 1000)}s`
}

export function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / 1048576).toFixed(1)} MB`
}
