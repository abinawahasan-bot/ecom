'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { usePaymentStore } from './payment-store'
import { SAMPLE_PAYMENT_METHODS } from './payment-sample-data'
import { PaymentMethodSelector } from './payment-method-selector'
import { PaymentButton } from './payment-button'
import { PaymentStatusView } from './payment-status'
import { PaymentMethodDetails, PaymentNotesField, PaymentTermsCheckbox } from './payment-form-fields'
import { PaymentSummaryCard } from './payment-summary'
import { PaymentRefundList, PaymentRefundPanel } from './payment-refund-panel'
import type { Currency, PaymentProvider, Refund } from '@/lib/payments/payment-types'

export interface PaymentPageProps {
  orderId: string
  orderNumber: string
  amount: number
  currency: Currency
  returnUrl?: string
  cancelUrl?: string
  onSuccess?: (intentId: string) => void
  onFailure?: (code: string, message: string) => void
  showRefundPanel?: boolean
  refunds?: Refund[]
  totalRefunded?: number
  className?: string
}

export function PaymentPage({
  orderId,
  orderNumber,
  amount,
  currency,
  returnUrl,
  cancelUrl,
  onSuccess,
  onFailure,
  showRefundPanel = false,
  refunds = [],
  totalRefunded = 0,
  className,
}: PaymentPageProps): React.JSX.Element {
  const availableMethods = usePaymentStore((s) => s.availableMethods)
  const setMethods = usePaymentStore((s) => s.setMethods)
  const selectedMethodId = usePaymentStore((s) => s.selectedMethodId)
  const step = usePaymentStore((s) => s.step)
  const setStep = usePaymentStore((s) => s.setStep)
  const error = usePaymentStore((s) => s.error)
  const processing = usePaymentStore((s) => s.processing)
  const setError = usePaymentStore((s) => s.setError)
  const lastIntent = usePaymentStore((s) => s.intents)

  React.useEffect(() => {
    if (availableMethods.length === 0) {
      setMethods(SAMPLE_PAYMENT_METHODS.map((m) => ({ ...m, availableCountries: [...m.availableCountries] })))
    }
  }, [availableMethods.length, setMethods])

  const selectedMethod = React.useMemo(() => {
    return availableMethods.find((m) => m.id === selectedMethodId) ?? null
  }, [availableMethods, selectedMethodId])

  const handleRetry = React.useCallback(() => {
    setError(null)
    setStep('select-method')
  }, [setError, setStep])

  const handleCancel = React.useCallback(() => {
    setError(null)
    setStep('select-method')
  }, [setError, setStep])

  const isFinal = step === 'succeeded' || step === 'failed' || step === 'expired' || step === 'cancelled'
  const latestIntent = React.useMemo(() => {
    const all = Object.values(lastIntent)
    if (all.length === 0) return undefined
    return all.reduce((acc, cur) => (cur.updatedAt > acc.updatedAt ? cur : acc))
  }, [lastIntent])

  return (
    <div className={cn('mx-auto max-w-3xl space-y-6 p-4 md:p-8', className)} data-testid="payment-page" data-order-id={orderId}>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Complete your payment</h1>
        <p className="text-sm text-muted-foreground">Order {orderNumber}</p>
      </header>

      <PaymentSummaryCard
        orderId={orderId}
        orderNumber={orderNumber}
        paymentIntentId={latestIntent?.id ?? 'pending'}
        status={resolveOrderStatus(step)}
        amount={amount}
        currency={currency}
        refundedAmount={totalRefunded}
        provider={(selectedMethod?.provider ?? 'stripe') as PaymentProvider}
        paymentMethodLabel={selectedMethod?.label ?? 'Not selected'}
        createdAt={new Date().toISOString()}
        refunds={refunds}
      />

      {isFinal ? (
        <PaymentStatusView
          status={stepToStatus(step)}
          amount={amount}
          currency={currency}
          {...(processing?.message || error?.message ? { message: processing?.message ?? error?.message ?? '' } : {})}
          lastError={error ? { code: error.code, message: error.message } : null}
          {...(step === 'failed' || step === 'expired' ? { onRetry: handleRetry } : {})}
          {...(step === 'cancelled' || step === 'failed' ? { onCancel: handleCancel } : {})}
        />
      ) : (
        <div className="space-y-6 rounded-lg border bg-card p-6" data-testid="payment-flow">
          <section>
            <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">1. Choose a method</h2>
            <PaymentMethodSelector methods={availableMethods} groupByProvider />
          </section>

          {selectedMethod ? (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">2. Review</h2>
              <PaymentMethodDetails method={selectedMethod} />
              <div className="mt-3 space-y-3">
                <PaymentNotesField />
                <PaymentTermsCheckbox />
              </div>
            </section>
          ) : null}

          {error ? (
            <div className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive" data-testid="payment-page-error">
              {error.message} ({error.code})
            </div>
          ) : null}

          {selectedMethod ? (
            <section>
              <h2 className="mb-3 text-sm font-semibold uppercase tracking-wider text-muted-foreground">3. Pay</h2>
              <PaymentButton
                method={selectedMethod}
                amount={amount}
                currency={currency}
                orderId={orderId}
                orderNumber={orderNumber}
                {...(returnUrl ? { returnUrl } : {})}
                {...(cancelUrl ? { cancelUrl } : {})}
                {...(onSuccess ? { onSuccess } : {})}
                {...(onFailure ? { onFailure } : {})}
                onRequiresAction={(_intentId, redirectUrl) => {
                  if (redirectUrl && typeof window !== 'undefined') {
                    window.location.href = redirectUrl
                  }
                }}
              />
            </section>
          ) : null}
        </div>
      )}

      {showRefundPanel ? (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2" data-testid="payment-refund-section">
          <PaymentRefundPanel
            paymentIntentId={latestIntent?.id ?? 'pending'}
            paymentAmount={amount}
            currency={currency}
            totalRefunded={totalRefunded}
            isAdmin
            onSubmit={async ({ amount, reason, description }) => {
              try {
                const response = await fetch('/api/v1/payments/refunds', {
                  method: 'POST',
                  headers: { 'Content-Type': 'application/json' },
                  body: JSON.stringify({
                    paymentIntentId: latestIntent?.id ?? 'pending',
                    amount: { amount, currency },
                    reason,
                    description,
                    provider: selectedMethod?.provider ?? 'stripe',
                  }),
                })
                const data = (await response.json()) as { ok?: boolean; error?: { message: string } }
                if (!response.ok || data.error) {
                  return { ok: false, error: data.error?.message ?? 'Refund failed' }
                }
                return { ok: true }
              } catch (err) {
                return { ok: false, error: err instanceof Error ? err.message : 'Network error' }
              }
            }}
          />
          <PaymentRefundList refunds={refunds} currency={currency} />
        </div>
      ) : null}
    </div>
  )
}

function resolveOrderStatus(step: 'select-method' | 'enter-details' | 'processing' | 'succeeded' | 'failed' | 'expired' | 'cancelled'): 'pending' | 'paid' | 'failed' | 'cancelled' | 'refunded' | 'partially_refunded' {
  if (step === 'succeeded') return 'paid'
  if (step === 'failed') return 'failed'
  if (step === 'cancelled') return 'cancelled'
  if (step === 'expired') return 'failed'
  return 'pending'
}

function stepToStatus(step: 'succeeded' | 'failed' | 'expired' | 'cancelled'): 'succeeded' | 'failed' | 'expired' | 'cancelled' {
  return step
}
