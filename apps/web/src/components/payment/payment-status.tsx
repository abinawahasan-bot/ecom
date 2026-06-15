'use client'

import * as React from 'react'
import { CheckCircle2, Clock, XCircle, AlertCircle, Ban, RefreshCw } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatPaymentStatus, formatPaymentAmount } from './payment-helpers'
import type { PaymentStatus } from '@/lib/payments/payment-types'
import type { Currency } from '@/lib/payments/payment-types'

export interface PaymentStatusViewProps {
  status: PaymentStatus
  amount?: number
  currency?: Currency
  message?: string
  lastError?: { code: string; message: string } | null
  onRetry?: () => void
  onCancel?: () => void
  className?: string
  testId?: string
}

export function PaymentStatusView({
  status,
  amount,
  currency,
  message,
  lastError,
  onRetry,
  onCancel,
  className,
  testId = 'payment-status',
}: PaymentStatusViewProps): React.JSX.Element {
  const meta = formatPaymentStatus(status)
  const icon = getIcon(status)

  return (
    <div className={cn('flex flex-col items-center gap-4 rounded-lg border bg-card p-6 text-center', className)} data-testid={testId} data-status={status}>
      <div className={cn('flex h-12 w-12 items-center justify-center rounded-full', getIconBackground(meta.tone))} data-testid={`${testId}-icon`}>
        {icon}
      </div>
      <div>
        <h2 className="text-xl font-semibold" data-testid={`${testId}-label`}>{meta.label}</h2>
        {message ? <p className="mt-1 text-sm text-muted-foreground" data-testid={`${testId}-message`}>{message}</p> : null}
        {lastError ? (
          <p className="mt-1 text-xs text-destructive" data-testid={`${testId}-error`}>
            {lastError.message} ({lastError.code})
          </p>
        ) : null}
        {amount !== undefined && currency ? (
          <p className="mt-3 text-2xl font-bold" data-testid={`${testId}-amount`}>{formatPaymentAmount(amount, currency)}</p>
        ) : null}
      </div>
      {(onRetry || onCancel) ? (
        <div className="mt-2 flex flex-wrap items-center justify-center gap-2" data-testid={`${testId}-actions`}>
          {onRetry ? (
            <button type="button" onClick={onRetry} className="inline-flex items-center gap-1.5 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90" data-testid={`${testId}-retry`}>
              <RefreshCw className="h-4 w-4" /> Try again
            </button>
          ) : null}
          {onCancel ? (
            <button type="button" onClick={onCancel} className="inline-flex items-center gap-1.5 rounded-md border border-border bg-card px-4 py-2 text-sm font-semibold hover:bg-muted" data-testid={`${testId}-cancel`}>
              Cancel
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function getIcon(status: PaymentStatus): React.JSX.Element {
  switch (status) {
    case 'succeeded':
    case 'refunded':
    case 'partially_refunded':
      return <CheckCircle2 className="h-6 w-6 text-emerald-600" />
    case 'failed':
    case 'expired':
      return <XCircle className="h-6 w-6 text-destructive" />
    case 'cancelled':
      return <Ban className="h-6 w-6 text-muted-foreground" />
    case 'processing':
    case 'requires_action':
    case 'requires_confirmation':
    case 'requires_payment_method':
      return <Clock className="h-6 w-6 text-amber-600" />
    default:
      return <AlertCircle className="h-6 w-6 text-muted-foreground" />
  }
}

function getIconBackground(tone: 'success' | 'warning' | 'error' | 'info' | 'neutral'): string {
  switch (tone) {
    case 'success': return 'bg-emerald-100'
    case 'warning': return 'bg-amber-100'
    case 'error': return 'bg-red-100'
    case 'info': return 'bg-blue-100'
    case 'neutral': return 'bg-muted'
    default: return 'bg-muted'
  }
}
