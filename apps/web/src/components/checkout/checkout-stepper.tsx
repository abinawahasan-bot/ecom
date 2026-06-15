'use client'

import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { CheckoutStep } from './checkout-types'

export interface CheckoutStepperProps {
  currentStep: CheckoutStep
  steps?: CheckoutStepDef[]
  onStepClick?: (step: CheckoutStep) => void
  className?: string
}

export interface CheckoutStepDef {
  id: CheckoutStep
  label: string
}

export const DEFAULT_CHECKOUT_STEPS: CheckoutStepDef[] = [
  { id: 'information', label: 'Information' },
  { id: 'shipping', label: 'Shipping' },
  { id: 'payment', label: 'Payment' },
  { id: 'review', label: 'Review' },
]

export function CheckoutStepper({
  currentStep,
  steps = DEFAULT_CHECKOUT_STEPS,
  onStepClick,
  className,
}: CheckoutStepperProps): React.ReactElement {
  const currentIndex = steps.findIndex(s => s.id === currentStep)

  return (
    <ol
      role="list"
      className={cn(
        'flex w-full items-center justify-between gap-2',
        className,
      )}
    >
      {steps.map((step, idx) => {
        const status: 'pending' | 'active' | 'complete' =
          idx < currentIndex ? 'complete' : idx === currentIndex ? 'active' : 'pending'

        const clickable = Boolean(onStepClick) && status === 'complete'
        const isLast = idx === steps.length - 1

        return (
          <li
            key={step.id}
            className={cn('flex flex-1 items-center gap-2', isLast && 'flex-none')}
          >
            <div className="flex items-center gap-2">
              {clickable ? (
                <button
                  type="button"
                  onClick={() => onStepClick?.(step.id)}
                  className={cn(
                    'inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 text-2xs font-semibold transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
                    status === 'complete'
                      ? 'border-ink-900 bg-ink-900 text-paper-100 hover:bg-ink-800'
                      : 'border-stone-300 text-ink-500',
                  )}
                  aria-label={`Go to step: ${step.label}`}
                >
                  {status === 'complete' ? (
                    <Check className="h-3.5 w-3.5" aria-hidden={true} />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </button>
              ) : (
                <span
                  className={cn(
                    'inline-flex h-7 w-7 flex-shrink-0 items-center justify-center rounded-full border-2 text-2xs font-semibold',
                    status === 'active'
                      ? 'border-ink-900 bg-paper-50 text-ink-900'
                      : status === 'complete'
                        ? 'border-ink-900 bg-ink-900 text-paper-100'
                        : 'border-stone-300 bg-paper-50 text-ink-500',
                  )}
                  aria-current={status === 'active' ? 'step' : undefined}
                  aria-hidden={true}
                >
                  {status === 'complete' ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <span>{idx + 1}</span>
                  )}
                </span>
              )}
              <span
                className={cn(
                  'text-xs font-medium uppercase tracking-wider',
                  status === 'active'
                    ? 'text-ink-900'
                    : status === 'complete'
                      ? 'text-ink-700'
                      : 'text-ink-400',
                )}
              >
                {step.label}
              </span>
            </div>
            {!isLast ? (
              <span
                className={cn(
                  'h-px flex-1',
                  idx < currentIndex ? 'bg-ink-900' : 'bg-stone-200',
                )}
                aria-hidden={true}
              />
            ) : null}
          </li>
        )
      })}
    </ol>
  )
}
