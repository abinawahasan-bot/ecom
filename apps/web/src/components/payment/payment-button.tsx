'use client'

import * as React from 'react'
import { CreditCard, Loader2, Lock, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { usePaymentStore } from './payment-store'
import type { PaymentMethodOption } from './payment-types'
import { formatPaymentAmount } from './payment-helpers'
import type { Currency } from '@/lib/payments/payment-types'

export interface PaymentButtonProps {
  method: PaymentMethodOption
  amount: number
  currency: Currency
  orderId: string
  orderNumber: string
  returnUrl?: string
  cancelUrl?: string
  onSuccess?: (intentId: string) => void
  onFailure?: (code: string, message: string) => void
  onRequiresAction?: (intentId: string, redirectUrl?: string) => void
  className?: string
  disabled?: boolean
  label?: string
}

export function PaymentButton({
  method,
  amount,
  currency,
  orderId,
  orderNumber,
  returnUrl,
  cancelUrl,
  onSuccess,
  onFailure,
  onRequiresAction,
  className,
  disabled = false,
  label,
}: PaymentButtonProps): React.JSX.Element {
  const [submitting, setSubmitting] = React.useState(false)
  const setProcessing = usePaymentStore((s) => s.setProcessing)
  const setError = usePaymentStore((s) => s.setError)
  const setStep = usePaymentStore((s) => s.setStep)
  const recordIntent = usePaymentStore((s) => s.recordIntent)
  const updateIntent = usePaymentStore((s) => s.updateIntent)
  const acceptTerms = usePaymentStore((s) => s.form.acceptTerms)

  const handleClick = React.useCallback(async () => {
    if (disabled || submitting) return
    if (!acceptTerms) {
      setError({ code: 'terms_not_accepted', message: 'You must accept the terms to continue', retriable: true, fieldErrors: { acceptTerms: 'Required' } })
      return
    }
    setSubmitting(true)
    setError(null)
    setStep('processing')
    setProcessing({ status: 'processing', message: 'Creating payment session…', showRetry: false, showCancel: true, redirectUrl: null, requiresAction: false })

    try {
      const response = await fetch('/api/v1/payments/intents', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId,
          orderNumber,
          amount: { amount, currency },
          provider: method.provider,
          paymentMethodKind: method.kind,
          customer: { email: 'customer@example.com' },
          ...(returnUrl ? { returnUrl } : {}),
          ...(cancelUrl ? { cancelUrl } : {}),
        }),
      })
      const data = (await response.json()) as { intent?: { id: string; status: string; redirectUrl?: string; clientSecret?: string; lastError?: { code: string; message: string } }; error?: { code: string; message: string } }
      if (!response.ok || data.error) {
        const errorCode = data.error?.code ?? 'unknown'
        const errorMessage = data.error?.message ?? 'Payment failed'
        setError({ code: errorCode, message: errorMessage, retriable: true, fieldErrors: {} })
        setStep('failed')
        onFailure?.(errorCode, errorMessage)
        return
      }
      const intent = data.intent
      if (!intent) {
        setError({ code: 'no_intent', message: 'No payment intent returned', retriable: true, fieldErrors: {} })
        setStep('failed')
        return
      }
      recordIntent({ id: intent.id, provider: method.provider, status: intent.status as never, amount: { amount, currency }, ...(intent.redirectUrl ? { redirectUrl: intent.redirectUrl } : {}), createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() })
      if (intent.status === 'requires_action' || intent.redirectUrl) {
        setProcessing({ status: 'requires_action', message: 'Additional authentication required', showRetry: false, showCancel: true, redirectUrl: intent.redirectUrl ?? null, requiresAction: true })
        onRequiresAction?.(intent.id, intent.redirectUrl)
        return
      }
      setProcessing({ status: 'succeeded', message: 'Payment completed', showRetry: false, showCancel: false, redirectUrl: null, requiresAction: false })
      updateIntent(intent.id, { status: 'succeeded' })
      setStep('succeeded')
      onSuccess?.(intent.id)
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Network error'
      setError({ code: 'network_error', message, retriable: true, fieldErrors: {} })
      setStep('failed')
      onFailure?.('network_error', message)
    } finally {
      setSubmitting(false)
    }
  }, [acceptTerms, amount, cancelUrl, currency, disabled, method.kind, method.provider, onFailure, onRequiresAction, onSuccess, orderId, orderNumber, returnUrl, setError, setProcessing, setStep, recordIntent, updateIntent, submitting])

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || submitting}
      aria-busy={submitting}
      className={cn(
        'group relative flex w-full items-center justify-center gap-2 rounded-md bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground',
        'shadow-sm transition-all hover:bg-primary/90 focus:outline-none focus:ring-2 focus:ring-primary/40',
        'disabled:cursor-not-allowed disabled:opacity-50',
        className,
      )}
      data-testid="payment-button"
    >
      {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <CreditCard className="h-4 w-4" />}
      <span>{label ?? `Pay ${formatPaymentAmount(amount, currency)}`}</span>
      <div className="absolute right-3 top-1/2 flex -translate-y-1/2 items-center gap-1 text-[10px] text-primary-foreground/70">
        <ShieldCheck className="h-3 w-3" />
        <Lock className="h-3 w-3" />
      </div>
    </button>
  )
}
