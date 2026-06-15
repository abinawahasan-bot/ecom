import type { InvoiceStatus, PayoutStatus, TaxType, TransactionStatus } from '@/lib/finance/finance-types'

export const transactionStatusToneMap: Record<TransactionStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  pending: 'neutral',
  authorized: 'primary',
  captured: 'success',
  settled: 'success',
  refunded: 'warning',
  partially_refunded: 'warning',
  voided: 'neutral',
  failed: 'danger',
  disputed: 'danger',
  chargeback: 'danger',
}

export const invoiceStatusToneMap: Record<InvoiceStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  draft: 'neutral',
  open: 'primary',
  paid: 'success',
  partially_paid: 'warning',
  overdue: 'danger',
  void: 'neutral',
  uncollectible: 'danger',
  written_off: 'danger',
}

export const payoutStatusToneMap: Record<PayoutStatus, 'success' | 'warning' | 'danger' | 'primary' | 'neutral'> = {
  pending: 'neutral',
  in_transit: 'primary',
  paid: 'success',
  failed: 'danger',
  returned: 'warning',
  cancelled: 'neutral',
}

export const taxTypeLabels: Record<TaxType, string> = {
  vat: 'VAT',
  gst: 'GST',
  sales_tax: 'Sales Tax',
  service_tax: 'Service Tax',
  excise: 'Excise',
  customs: 'Customs',
  import_duty: 'Import Duty',
  none: 'None',
  reverse_charge: 'Reverse Charge',
  exempt: 'Exempt',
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

export function formatMoney(amount: number, currency: string) {
  return `${amount.toFixed(2)} ${currency}`
}

export function formatTimestamp(iso?: string) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleString() } catch { return iso }
}

export function formatDate(iso?: string) {
  if (!iso) return '—'
  try { return new Date(iso).toLocaleDateString() } catch { return iso }
}
