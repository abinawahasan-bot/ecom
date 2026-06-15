'use client'

import { useState, type FormEvent } from 'react'
import { Tag, X, Loader2 } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface CouponInputProps {
  onApply: (code: string) => void | Promise<void>
  onClear?: () => void
  appliedCode?: string
  error?: string | null
  loading?: boolean
  disabled?: boolean
  className?: string
  placeholder?: string
  buttonLabel?: string
  formId?: string
}

export function CouponInput({
  onApply,
  onClear,
  appliedCode,
  error,
  loading = false,
  disabled = false,
  className,
  placeholder = 'Enter coupon code',
  buttonLabel = 'Apply',
  formId = 'coupon-input',
}: CouponInputProps): React.ReactElement {
  const [code, setCode] = useState('')

  if (appliedCode) {
    return (
      <div
        className={cn(
          'flex items-center justify-between gap-2 rounded-sm border border-sage-200 bg-sage-50 px-3 py-2',
          className,
        )}
      >
        <span className="flex items-center gap-2 text-sm font-medium text-sage-700">
          <Tag className="h-3.5 w-3.5" aria-hidden={true} />
          {appliedCode}
        </span>
        {onClear ? (
          <button
            type="button"
            onClick={onClear}
            className="inline-flex items-center gap-1 text-2xs font-semibold uppercase tracking-wider text-sage-700 transition-colors hover:text-sage-800 focus:outline-none focus-visible:underline"
            aria-label={`Remove coupon ${appliedCode}`}
          >
            <X className="h-3 w-3" aria-hidden={true} />
            Remove
          </button>
        ) : null}
      </div>
    )
  }

  const handleSubmit = async (e: FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault()
    const trimmed = code.trim()
    if (!trimmed || loading || disabled) return
    await onApply(trimmed.toUpperCase())
  }

  const hasError = Boolean(error)
  const errorId = `${formId}-error`

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      noValidate
      className={cn('flex flex-col gap-1.5', className)}
    >
      <div className="flex flex-col gap-1 sm:flex-row sm:items-stretch">
        <input
          id={`${formId}-code`}
          type="text"
          value={code}
          onChange={e => setCode(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          disabled={disabled || loading}
          aria-invalid={hasError}
          aria-describedby={hasError ? errorId : undefined}
          className={cn(
            'h-11 flex-1 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm uppercase tracking-wider text-ink-900 placeholder:text-ink-400 placeholder:normal-case placeholder:tracking-normal focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900',
            hasError && 'border-ember-600 focus:border-ember-600 focus:ring-ember-600',
          )}
        />
        <button
          type="submit"
          disabled={disabled || loading || code.trim().length === 0}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm border border-ink-900 bg-paper-50 px-5 text-xs font-medium uppercase tracking-wider text-ink-900 transition-colors hover:bg-ink-900 hover:text-paper-100 disabled:cursor-not-allowed disabled:border-stone-300 disabled:bg-paper-100 disabled:text-ink-400 disabled:hover:bg-paper-100 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          {loading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden={true} />
          ) : null}
          {buttonLabel}
        </button>
      </div>
      {hasError ? (
        <p id={errorId} className="text-2xs text-ember-700" role="alert">
          {error}
        </p>
      ) : null}
    </form>
  )
}
