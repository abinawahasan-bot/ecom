'use client'

import * as React from 'react'
import { usePaymentStore } from './payment-store'
import { formatRefundReason, formatRefundStatus, formatPaymentAmount, parseAmountInput } from './payment-helpers'
import { cn } from '@/lib/utils'
import type { Refund } from '@/lib/payments/payment-types'
import type { Currency } from '@/lib/payments/payment-types'

export interface PaymentRefundPanelProps {
  paymentIntentId: string
  paymentAmount: number
  currency: Currency
  totalRefunded: number
  isAdmin?: boolean
  onSubmit?: (request: { amount: number; reason: Refund['reason']; description?: string }) => Promise<{ ok: boolean; error?: string }>
  className?: string
}

const REFUND_REASONS: Refund['reason'][] = ['duplicate', 'fraudulent', 'requested_by_customer', 'expired_uncaptured_charge', 'admin_adjustment']

export function PaymentRefundPanel({
  paymentIntentId,
  paymentAmount,
  currency,
  totalRefunded,
  isAdmin = false,
  onSubmit,
  className,
}: PaymentRefundPanelProps): React.JSX.Element {
  const refundForm = usePaymentStore((s) => s.refundForm)
  const updateRefundForm = usePaymentStore((s) => s.updateRefundForm)
  const [submitting, setSubmitting] = React.useState(false)
  const [submitError, setSubmitError] = React.useState<string | null>(null)
  const [localError, setLocalError] = React.useState<Record<string, string>>({})

  const remaining = Math.max(0, paymentAmount - totalRefunded)
  const parsedAmount = parseAmountInput(refundForm.amountInput, currency) ?? 0

  const handleSubmit = React.useCallback(async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setSubmitError(null)
    const nextErrors: Record<string, string> = {}
    if (parsedAmount <= 0) nextErrors['amount'] = 'Enter a positive amount'
    if (parsedAmount > remaining) nextErrors['amount'] = `Maximum refundable is ${formatPaymentAmount(remaining, currency)}`
    if (!refundForm.reason) nextErrors['reason'] = 'Select a reason'
    if (!refundForm.confirmAcknowledged) nextErrors['confirm'] = 'You must confirm'
    if (Object.keys(nextErrors).length > 0) {
      setLocalError(nextErrors)
      updateRefundForm({ errors: nextErrors })
      return
    }
    setLocalError({})
    updateRefundForm({ errors: {} })
    setSubmitting(true)
    try {
      const result = await onSubmit?.({ amount: parsedAmount, reason: refundForm.reason as Refund['reason'], ...(refundForm.description ? { description: refundForm.description } : {}) })
      if (result && !result.ok) {
        setSubmitError(result.error ?? 'Refund failed')
        return
      }
      updateRefundForm({ amountInput: '', reason: '', description: '', confirmAcknowledged: false })
    } finally {
      setSubmitting(false)
    }
  }, [currency, onSubmit, parsedAmount, refundForm, remaining, updateRefundForm])

  return (
    <form onSubmit={handleSubmit} className={cn('space-y-4 rounded-lg border bg-card p-6', className)} data-testid="payment-refund-panel" data-payment-intent-id={paymentIntentId}>
      <div>
        <h3 className="text-lg font-semibold">Issue refund</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          Refundable balance: <span className="font-medium text-foreground">{formatPaymentAmount(remaining, currency)}</span> of {formatPaymentAmount(paymentAmount, currency)}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Amount</span>
          <input
            type="text"
            inputMode="decimal"
            value={refundForm.amountInput}
            onChange={(e) => updateRefundForm({ amountInput: e.target.value })}
            placeholder={String(remaining || 0)}
            disabled={submitting || remaining <= 0}
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            data-testid="refund-amount-input"
          />
          {localError['amount'] || refundForm.errors['amount'] ? (
            <p className="mt-1 text-xs text-destructive">{localError['amount'] ?? refundForm.errors['amount']}</p>
          ) : null}
        </label>
        <label className="block">
          <span className="text-xs font-medium text-muted-foreground">Reason</span>
          <select
            value={refundForm.reason}
            onChange={(e) => updateRefundForm({ reason: e.target.value as Refund['reason'] | '' })}
            disabled={submitting}
            className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
            data-testid="refund-reason-select"
          >
            <option value="">Select a reason</option>
            {REFUND_REASONS.map((reason) => (
              <option key={reason} value={reason}>{formatRefundReason(reason)}</option>
            ))}
          </select>
          {localError['reason'] || refundForm.errors['reason'] ? (
            <p className="mt-1 text-xs text-destructive">{localError['reason'] ?? refundForm.errors['reason']}</p>
          ) : null}
        </label>
      </div>

      <label className="block">
        <span className="text-xs font-medium text-muted-foreground">Description (optional)</span>
        <textarea
          value={refundForm.description}
          onChange={(e) => updateRefundForm({ description: e.target.value })}
          rows={2}
          disabled={submitting}
          className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
          data-testid="refund-description"
        />
      </label>

      <label className="flex items-start gap-2">
        <input
          type="checkbox"
          checked={refundForm.confirmAcknowledged}
          onChange={(e) => updateRefundForm({ confirmAcknowledged: e.target.checked })}
          disabled={submitting}
          className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
          data-testid="refund-confirm"
        />
        <span className="text-xs text-muted-foreground">
          {isAdmin
            ? 'I confirm this refund is authorized and accurate. The customer will be notified.'
            : 'I confirm I would like to request a refund for this order. The merchant will review and process the request.'}
        </span>
      </label>
      {localError['confirm'] ? <p className="text-xs text-destructive">{localError['confirm']}</p> : null}

      {submitError ? <p className="rounded-md bg-destructive/10 px-3 py-2 text-xs text-destructive" data-testid="refund-submit-error">{submitError}</p> : null}

      <button
        type="submit"
        disabled={submitting || remaining <= 0}
        className="w-full rounded-md bg-primary px-4 py-2.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:cursor-not-allowed disabled:opacity-50"
        data-testid="refund-submit"
      >
        {submitting ? 'Submitting…' : 'Submit refund request'}
      </button>
    </form>
  )
}

export interface PaymentRefundListProps {
  refunds: Refund[]
  currency: Currency
  className?: string
}

export function PaymentRefundList({ refunds, currency, className }: PaymentRefundListProps): React.JSX.Element {
  if (refunds.length === 0) {
    return (
      <div className={cn('rounded-md border border-dashed bg-muted/30 p-6 text-center text-sm text-muted-foreground', className)} data-testid="payment-refund-list-empty">
        No refunds issued for this payment.
      </div>
    )
  }
  return (
    <ul className={cn('space-y-2', className)} data-testid="payment-refund-list">
      {refunds.map((refund) => {
        const status = formatRefundStatus(refund.status)
        return (
          <li key={refund.id} className="flex items-center justify-between rounded-md border bg-card p-3" data-testid={`refund-item-${refund.id}`}>
            <div>
              <p className="text-sm font-medium">{formatPaymentAmount(refund.amount.amount, currency)}</p>
              <p className="text-xs text-muted-foreground">{formatRefundReason(refund.reason)}</p>
              <p className="text-[10px] text-muted-foreground">{new Date(refund.createdAt).toLocaleString()}</p>
            </div>
            <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider', getStatusClass(status.tone))}>
              {status.label}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

function getStatusClass(tone: 'success' | 'warning' | 'error' | 'info' | 'neutral'): string {
  switch (tone) {
    case 'success': return 'bg-emerald-100 text-emerald-700'
    case 'warning': return 'bg-amber-100 text-amber-700'
    case 'error': return 'bg-red-100 text-red-700'
    case 'info': return 'bg-blue-100 text-blue-700'
    case 'neutral': return 'bg-muted text-muted-foreground'
    default: return 'bg-muted text-muted-foreground'
  }
}
