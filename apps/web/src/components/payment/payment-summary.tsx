'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import type { Currency, Refund } from '@/lib/payments/payment-types'
import { formatPaymentAmount, formatRefundStatus, formatRefundReason, formatPaymentStatus } from './payment-helpers'

export interface PaymentSummaryCardProps {
  orderId: string
  orderNumber: string
  paymentIntentId: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded'
  amount: number
  currency: Currency
  refundedAmount: number
  provider: 'stripe' | 'midtrans'
  paymentMethodLabel: string
  capturedAt?: string
  createdAt: string
  refunds: Refund[]
  className?: string
}

export function PaymentSummaryCard({
  orderId,
  orderNumber,
  paymentIntentId,
  status,
  amount,
  currency,
  refundedAmount,
  provider,
  paymentMethodLabel,
  capturedAt,
  createdAt,
  refunds,
  className,
}: PaymentSummaryCardProps): React.JSX.Element {
  const statusMeta = mapOrderStatus(status)
  const balance = Math.max(0, amount - refundedAmount)

  return (
    <div className={cn('space-y-4 rounded-lg border bg-card p-6', className)} data-testid="payment-summary" data-order-id={orderId} data-status={status}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">Payment summary</h3>
          <p className="text-xs text-muted-foreground">Order {orderNumber} • Intent {paymentIntentId}</p>
        </div>
        <span className={cn('rounded-full px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider', statusMeta.className)} data-testid="payment-summary-status">
          {statusMeta.label}
        </span>
      </div>

      <dl className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
        <dt className="text-muted-foreground">Method</dt>
        <dd className="text-right font-medium">{paymentMethodLabel}</dd>
        <dt className="text-muted-foreground">Provider</dt>
        <dd className="text-right font-medium uppercase">{provider}</dd>
        <dt className="text-muted-foreground">Total</dt>
        <dd className="text-right font-semibold">{formatPaymentAmount(amount, currency)}</dd>
        {refundedAmount > 0 ? (
          <>
            <dt className="text-muted-foreground">Refunded</dt>
            <dd className="text-right font-medium text-amber-600">−{formatPaymentAmount(refundedAmount, currency)}</dd>
          </>
        ) : null}
        <dt className="text-muted-foreground">Balance</dt>
        <dd className="text-right font-semibold">{formatPaymentAmount(balance, currency)}</dd>
        <dt className="text-muted-foreground">Created</dt>
        <dd className="text-right text-xs">{new Date(createdAt).toLocaleString()}</dd>
        {capturedAt ? (
          <>
            <dt className="text-muted-foreground">Captured</dt>
            <dd className="text-right text-xs">{new Date(capturedAt).toLocaleString()}</dd>
          </>
        ) : null}
      </dl>

      {refunds.length > 0 ? (
        <div className="border-t pt-4">
          <h4 className="mb-2 text-sm font-semibold">Refunds</h4>
          <ul className="space-y-2" data-testid="payment-summary-refunds">
            {refunds.map((refund) => {
              const meta = formatRefundStatus(refund.status)
              return (
                <li key={refund.id} className="flex items-center justify-between text-xs" data-testid={`payment-summary-refund-${refund.id}`}>
                  <span>{formatPaymentAmount(refund.amount.amount, currency)} • {formatRefundReason(refund.reason)}</span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase', getRefundClass(meta.tone))}>{meta.label}</span>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

function mapOrderStatus(status: 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded'): { label: string; className: string } {
  const meta = formatPaymentStatus(status === 'paid' ? 'succeeded' : status === 'pending' ? 'processing' : status === 'failed' ? 'failed' : status === 'cancelled' ? 'cancelled' : status === 'refunded' ? 'refunded' : 'partially_refunded')
  const map: Record<typeof meta.tone, string> = {
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
    neutral: 'bg-muted text-muted-foreground',
  }
  return { label: meta.label, className: map[meta.tone] }
}

function getRefundClass(tone: 'success' | 'warning' | 'error' | 'info' | 'neutral'): string {
  switch (tone) {
    case 'success': return 'bg-emerald-100 text-emerald-700'
    case 'warning': return 'bg-amber-100 text-amber-700'
    case 'error': return 'bg-red-100 text-red-700'
    case 'info': return 'bg-blue-100 text-blue-700'
    case 'neutral': return 'bg-muted text-muted-foreground'
    default: return 'bg-muted text-muted-foreground'
  }
}
