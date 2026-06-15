'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { usePaymentStore } from './payment-store'
import type { PaymentMethodGroup, PaymentMethodOption } from './payment-types'

export interface PaymentMethodSelectorProps {
  methods: PaymentMethodOption[]
  groupByProvider?: boolean
  onChange?: (methodId: string) => void
  className?: string
  disabled?: boolean
  defaultSelectedId?: string
}

export function PaymentMethodSelector({
  methods,
  groupByProvider = true,
  onChange,
  className,
  disabled = false,
  defaultSelectedId,
}: PaymentMethodSelectorProps): React.JSX.Element {
  const selectedMethodId = usePaymentStore((s) => s.selectedMethodId)
  const setSelectedMethod = usePaymentStore((s) => s.setSelectedMethod)

  React.useEffect(() => {
    if (defaultSelectedId) setSelectedMethod(defaultSelectedId)
  }, [defaultSelectedId, setSelectedMethod])

  const handleSelect = React.useCallback((id: string) => {
    if (disabled) return
    setSelectedMethod(id)
    onChange?.(id)
  }, [disabled, onChange, setSelectedMethod])

  if (groupByProvider) {
    const groups = groupMethods(methods)
    return (
      <div className={cn('space-y-6', className)} data-testid="payment-method-selector">
        {groups.map((group) => (
          <section key={group.provider} className="space-y-3" data-testid={`payment-group-${group.provider}`}>
            <h3 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">{group.providerLabel}</h3>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {group.methods.map((method) => (
                <PaymentMethodCard
                  key={method.id}
                  method={method}
                  selected={selectedMethodId === method.id}
                  onSelect={handleSelect}
                  disabled={disabled || !method.enabled}
                />
              ))}
            </div>
          </section>
        ))}
      </div>
    )
  }

  return (
    <div className={cn('grid grid-cols-1 gap-3 md:grid-cols-2', className)} data-testid="payment-method-selector">
      {methods.map((method) => (
        <PaymentMethodCard
          key={method.id}
          method={method}
          selected={selectedMethodId === method.id}
          onSelect={handleSelect}
          disabled={disabled || !method.enabled}
        />
      ))}
    </div>
  )
}

function PaymentMethodCard({
  method,
  selected,
  onSelect,
  disabled,
}: {
  method: PaymentMethodOption
  selected: boolean
  onSelect: (id: string) => void
  disabled: boolean
}): React.JSX.Element {
  return (
    <button
      type="button"
      role="radio"
      aria-checked={selected}
      disabled={disabled}
      onClick={() => onSelect(method.id)}
      className={cn(
        'group relative flex w-full flex-col gap-1 rounded-lg border p-4 text-left transition-all',
        'hover:border-primary/50 hover:shadow-sm',
        'focus:outline-none focus:ring-2 focus:ring-primary/40',
        selected ? 'border-primary bg-primary/5 shadow-sm' : 'border-border bg-card',
        disabled && 'cursor-not-allowed opacity-50 hover:border-border hover:shadow-none',
      )}
      data-testid={`payment-method-card-${method.id}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <div className="flex items-center gap-2">
            <span className="text-base font-semibold leading-tight">{method.label}</span>
            {method.badge ? <Badge variant={method.badge} /> : null}
          </div>
          <p className="mt-1 text-xs text-muted-foreground">{method.description}</p>
        </div>
        <Radio selected={selected} />
      </div>
      <div className="mt-3 flex items-center justify-between text-xs text-muted-foreground">
        <span>
          {method.feePercent > 0 ? `${method.feePercent.toFixed(1)}% + ${method.feeFixed}` : `Flat ${method.feeFixed}`} {method.feeCurrency} fee
        </span>
        <span>{method.availableCountries.length} countries</span>
      </div>
    </button>
  )
}

function Radio({ selected }: { selected: boolean }): React.JSX.Element {
  return (
    <span
      className={cn(
        'mt-0.5 inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
        selected ? 'border-primary bg-primary' : 'border-muted-foreground/40 bg-transparent',
      )}
      aria-hidden
    >
      {selected ? <span className="h-1.5 w-1.5 rounded-full bg-white" /> : null}
    </span>
  )
}

function Badge({ variant }: { variant: NonNullable<PaymentMethodOption['badge']> }): React.JSX.Element {
  const styles: Record<NonNullable<PaymentMethodOption['badge']>, string> = {
    recommended: 'bg-primary/10 text-primary',
    fastest: 'bg-emerald-100 text-emerald-700',
    lowest_fee: 'bg-amber-100 text-amber-700',
    new: 'bg-blue-100 text-blue-700',
  }
  return (
    <span className={cn('rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider', styles[variant])}>
      {variant.replace(/_/g, ' ')}
    </span>
  )
}

function groupMethods(methods: PaymentMethodOption[]): PaymentMethodGroup[] {
  const grouped = new Map<string, PaymentMethodGroup>()
  for (const method of methods) {
    const existing = grouped.get(method.provider)
    if (existing) {
      existing.methods.push(method)
    } else {
      grouped.set(method.provider, {
        provider: method.provider,
        providerLabel: method.provider === 'stripe' ? 'Stripe' : 'Midtrans',
        methods: [method],
      })
    }
  }
  return Array.from(grouped.values())
}
