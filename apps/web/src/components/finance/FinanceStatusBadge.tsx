'use client'
import { badgeTone, invoiceStatusToneMap, payoutStatusToneMap, taxTypeLabels, transactionStatusToneMap } from './finance-ui-helpers'
import type { InvoiceStatus, PayoutStatus, TaxType, TransactionStatus } from '@/lib/finance/finance-types'

export function TransactionStatusBadge({ status }: { status: TransactionStatus }) {
  return <span data-testid="txn-status-badge" data-tone={transactionStatusToneMap[status]} style={badgeTone(transactionStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</span>
}

export function InvoiceStatusBadge({ status }: { status: InvoiceStatus }) {
  return <span data-testid="invoice-status-badge" data-tone={invoiceStatusToneMap[status]} style={badgeTone(invoiceStatusToneMap[status])}>{status.split('_').map((s) => s.charAt(0).toUpperCase() + s.slice(1)).join(' ')}</span>
}

export function PayoutStatusBadge({ status }: { status: PayoutStatus }) {
  return <span data-testid="payout-status-badge" data-tone={payoutStatusToneMap[status]} style={badgeTone(payoutStatusToneMap[status])}>{status.charAt(0).toUpperCase() + status.slice(1).replace('_', ' ')}</span>
}

export function TaxTypeBadge({ type }: { type: TaxType }) {
  return <span data-testid="tax-type-badge" style={badgeTone('primary')}>{taxTypeLabels[type]}</span>
}
