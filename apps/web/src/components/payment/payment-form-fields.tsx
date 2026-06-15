'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { usePaymentStore } from './payment-store'
import type { PaymentMethodOption } from './payment-types'

export interface PaymentTermsCheckboxProps {
  className?: string
}

export function PaymentTermsCheckbox({ className }: PaymentTermsCheckboxProps): React.JSX.Element {
  const acceptTerms = usePaymentStore((s) => s.form.acceptTerms)
  const updateForm = usePaymentStore((s) => s.updateForm)
  return (
    <label className={cn('flex items-start gap-2 text-xs text-muted-foreground', className)}>
      <input
        type="checkbox"
        checked={acceptTerms}
        onChange={(e) => updateForm({ acceptTerms: e.target.checked })}
        className="mt-0.5 h-4 w-4 rounded border-border text-primary focus:ring-primary"
        data-testid="payment-terms-checkbox"
      />
      <span>
        I agree to the <a href="/legal/terms" className="font-medium text-primary hover:underline">Terms of Service</a> and <a href="/legal/privacy" className="font-medium text-primary hover:underline">Privacy Policy</a>, and authorise the payment to be processed by the selected provider.
      </span>
    </label>
  )
}

export interface PaymentNotesFieldProps {
  className?: string
  maxLength?: number
}

export function PaymentNotesField({ className, maxLength = 500 }: PaymentNotesFieldProps): React.JSX.Element {
  const notes = usePaymentStore((s) => s.form.notes)
  const updateForm = usePaymentStore((s) => s.updateForm)
  return (
    <label className={cn('block', className)}>
      <span className="text-xs font-medium text-muted-foreground">Order notes (optional)</span>
      <textarea
        value={notes}
        onChange={(e) => updateForm({ notes: e.target.value.slice(0, maxLength) })}
        rows={2}
        maxLength={maxLength}
        placeholder="Add any special instructions…"
        className="mt-1 block w-full rounded-md border border-border bg-background px-3 py-2 text-sm focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        data-testid="payment-notes-field"
      />
      <span className="mt-1 block text-right text-[10px] text-muted-foreground">{notes.length}/{maxLength}</span>
    </label>
  )
}

export interface PaymentMethodDetailsProps {
  method: PaymentMethodOption
  className?: string
}

export function PaymentMethodDetails({ method, className }: PaymentMethodDetailsProps): React.JSX.Element {
  return (
    <div className={cn('rounded-md border border-dashed bg-muted/30 p-3 text-xs', className)} data-testid="payment-method-details">
      <p className="font-medium text-foreground">{method.label}</p>
      <p className="mt-0.5 text-muted-foreground">{method.description}</p>
      <p className="mt-1 text-muted-foreground">Provider: {method.provider === 'stripe' ? 'Stripe' : 'Midtrans'} • Fee: {method.feePercent.toFixed(1)}% + {method.feeFixed} {method.feeCurrency}</p>
    </div>
  )
}
