'use client'

import { useId, useState, type InputHTMLAttributes, type ReactNode, type Ref, type TextareaHTMLAttributes } from 'react'
import { cva } from 'class-variance-authority'
import { Eye, EyeOff, X } from 'lucide-react'
import { cn } from '@/lib/utils'

const inputVariants = cva(
  'block w-full rounded-sm border bg-paper-50 text-sm text-ink-900 transition-colors placeholder:text-ink-400 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      size: {
        sm: 'h-9 px-2.5 text-xs',
        md: 'h-11 px-3',
        lg: 'h-12 px-4 text-base',
      },
      tone: {
        default: 'border-stone-300 focus:border-ink-900 focus:ring-ink-900',
        error: 'border-ember-600 focus:border-ember-700 focus:ring-ember-600',
      },
    },
    defaultVariants: { size: 'md', tone: 'default' },
  },
)

export type InputSize = 'sm' | 'md' | 'lg'
export type InputTone = 'default' | 'error'

export interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'size'> {
  label?: string
  hint?: string
  error?: string | undefined
  required?: boolean
  leadingIcon?: ReactNode
  trailingIcon?: ReactNode
  clearable?: boolean
  onClear?: () => void
  containerClassName?: string
  showPasswordToggle?: boolean
  size?: InputSize
  tone?: InputTone
  ref?: Ref<HTMLInputElement>
}

export function Input({
  label,
  hint,
  error,
  required,
  leadingIcon,
  trailingIcon,
  clearable = false,
  onClear,
  showPasswordToggle = false,
  size = 'md',
  tone,
  type = 'text',
  id,
  className,
  containerClassName,
  value,
  defaultValue,
  onChange,
  disabled,
  ref,
  ...rest
}: InputProps): React.ReactElement {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState<string>(
    (defaultValue as string | number | readonly string[] | undefined)?.toString() ?? '',
  )
  const [revealPassword, setRevealPassword] = useState(false)
  const currentValue = isControlled ? (value as string | number | readonly string[]) : internalValue
  const isEmpty = currentValue === '' || currentValue === undefined || currentValue === null
  const computedTone: InputTone = error ? 'error' : (tone ?? 'default')
  const effectiveType = showPasswordToggle && type === 'password' && revealPassword ? 'text' : type

  const describedBy: string[] = []
  if (hint && !error) describedBy.push(`${inputId}-hint`)
  if (error) describedBy.push(`${inputId}-error`)

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (!isControlled) setInternalValue(event.target.value)
    onChange?.(event)
  }

  const handleClear = () => {
    if (!isControlled) setInternalValue('')
    onClear?.()
  }

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="label flex items-center gap-1">
          <span>{label}</span>
          {required ? (
            <span aria-hidden="true" className="text-ember-600">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <div className="relative">
        {leadingIcon ? (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-3 text-ink-500"
          >
            {leadingIcon}
          </div>
        ) : null}
        <input
          id={inputId}
          ref={ref}
          type={effectiveType}
          value={currentValue}
          onChange={handleChange}
          disabled={disabled}
          required={required}
          aria-invalid={Boolean(error) || undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy.length > 0 ? describedBy.join(' ') : undefined}
          className={cn(
            inputVariants({ size, tone: computedTone }),
            leadingIcon ? 'pl-10' : '',
            trailingIcon || clearable || (showPasswordToggle && type === 'password') ? 'pr-10' : '',
            className,
          )}
          {...rest}
        />
        <div className="absolute inset-y-0 right-0 flex items-center gap-1 pr-2 text-ink-500">
          {clearable && !isEmpty ? (
            <button
              type="button"
              onClick={handleClear}
              disabled={disabled}
              aria-label="Clear input"
              className="rounded-full p-1 transition-colors hover:bg-paper-200 hover:text-ink-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          ) : null}
          {showPasswordToggle && type === 'password' ? (
            <button
              type="button"
              onClick={() => setRevealPassword(v => !v)}
              disabled={disabled}
              aria-label={revealPassword ? 'Hide password' : 'Show password'}
              aria-pressed={revealPassword}
              className="rounded-full p-1 transition-colors hover:bg-paper-200 hover:text-ink-700 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              {revealPassword ? (
                <EyeOff className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Eye className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          ) : null}
          {trailingIcon && !clearable && !(showPasswordToggle && type === 'password') ? (
            <div aria-hidden="true" className="flex items-center pr-1">
              {trailingIcon}
            </div>
          ) : null}
        </div>
      </div>
      {hint && !error ? (
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

const textareaVariants = cva(
  'block w-full rounded-sm border bg-paper-50 px-3 py-2 text-sm text-ink-900 transition-colors placeholder:text-ink-400 focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50',
  {
    variants: {
      tone: {
        default: 'border-stone-300 focus:border-ink-900 focus:ring-ink-900',
        error: 'border-ember-600 focus:border-ember-700 focus:ring-ember-600',
      },
    },
    defaultVariants: { tone: 'default' },
  },
)

export type TextareaTone = 'default' | 'error'

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  hint?: string
  error?: string | undefined
  required?: boolean
  containerClassName?: string
  tone?: TextareaTone
  ref?: Ref<HTMLTextAreaElement>
}

export function Textarea({
  label,
  hint,
  error,
  required,
  id,
  className,
  containerClassName,
  tone,
  ref,
  ...rest
}: TextareaProps): React.ReactElement {
  const generatedId = useId()
  const inputId = id ?? generatedId
  const describedBy: string[] = []
  if (hint && !error) describedBy.push(`${inputId}-hint`)
  if (error) describedBy.push(`${inputId}-error`)
  const computedTone: TextareaTone = error ? 'error' : (tone ?? 'default')

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label htmlFor={inputId} className="label flex items-center gap-1">
          <span>{label}</span>
          {required ? (
            <span aria-hidden="true" className="text-ember-600">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <textarea
        id={inputId}
        ref={ref}
        required={required}
        aria-invalid={Boolean(error) || undefined}
        aria-required={required || undefined}
        aria-describedby={describedBy.length > 0 ? describedBy.join(' ') : undefined}
        className={cn(textareaVariants({ tone: computedTone }), 'min-h-24 resize-y', className)}
        {...rest}
      />
      {hint && !error ? (
        <p id={`${inputId}-hint`} className="mt-1 text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${inputId}-error`} className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
