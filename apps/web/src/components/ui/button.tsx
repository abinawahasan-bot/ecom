'use client'

import { type ButtonHTMLAttributes, type ReactNode, type Ref } from 'react'
import { Loader2 } from 'lucide-react'
import { cva } from 'class-variance-authority'
import { cn } from '@/lib/utils'

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-2 rounded-sm font-medium tracking-wide whitespace-nowrap select-none transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:ring-offset-paper-100 disabled:cursor-not-allowed disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
  {
    variants: {
      variant: {
        primary: 'bg-ink-900 text-paper-100 hover:bg-ink-800 active:bg-ink-700 focus-visible:ring-ink-900',
        secondary: 'bg-paper-100 text-ink-900 border border-ink-900 hover:bg-ink-900 hover:text-paper-100 focus-visible:ring-ink-900',
        outline: 'bg-transparent text-ink-900 border border-stone-300 hover:border-ink-900 hover:bg-paper-200 focus-visible:ring-ink-900',
        ghost: 'bg-transparent text-ink-700 hover:bg-paper-200 hover:text-ink-900 focus-visible:ring-ink-900',
        danger: 'bg-ember-600 text-paper-50 hover:bg-ember-700 active:bg-ember-700 focus-visible:ring-ember-600',
        link: 'bg-transparent text-ink-900 underline-offset-4 hover:underline focus-visible:ring-ink-900 px-0 h-auto',
      },
      size: {
        xs: 'h-7 px-2.5 text-xs',
        sm: 'h-9 px-3 text-xs',
        md: 'h-11 px-4 text-sm',
        lg: 'h-12 px-6 text-base',
        xl: 'h-14 px-8 text-base',
        icon: 'h-10 w-10 p-0',
        'icon-sm': 'h-8 w-8 p-0',
        'icon-lg': 'h-12 w-12 p-0',
      },
      fullWidth: {
        true: 'w-full',
        false: '',
      },
    },
    defaultVariants: {
      variant: 'primary',
      size: 'md',
      fullWidth: false,
    },
  },
)

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'link'
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'icon' | 'icon-sm' | 'icon-lg'

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant
  size?: ButtonSize
  isLoading?: boolean
  loadingText?: string
  leftIcon?: ReactNode
  rightIcon?: ReactNode
  fullWidth?: boolean
  ref?: Ref<HTMLButtonElement>
}

export function Button({
  variant = 'primary',
  size = 'md',
  isLoading = false,
  loadingText,
  leftIcon,
  rightIcon,
  fullWidth = false,
  className,
  children,
  disabled,
  type = 'button',
  'aria-label': ariaLabel,
  ref,
  ...rest
}: ButtonProps): React.ReactElement {
  const isDisabled = disabled || isLoading
  const hasOnlyIcon = !children && (Boolean(leftIcon) || Boolean(rightIcon) || isLoading)
  const computedSize: ButtonSize = hasOnlyIcon && size === 'md' ? 'icon' : size
  const accessibleLabel = hasOnlyIcon && !ariaLabel && !loadingText ? children?.toString() : ariaLabel
  const classes = cn(buttonVariants({ variant, size: computedSize, fullWidth }), className)

  return (
    <button
      ref={ref}
      type={type}
      disabled={isDisabled}
      aria-busy={isLoading || undefined}
      aria-disabled={isDisabled || undefined}
      aria-label={accessibleLabel}
      className={classes}
      {...rest}
    >
      {isLoading ? (
        <>
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
          {loadingText ? <span>{loadingText}</span> : null}
        </>
      ) : (
        <>
          {leftIcon ? <span aria-hidden="true">{leftIcon}</span> : null}
          {children}
          {rightIcon ? <span aria-hidden="true">{rightIcon}</span> : null}
        </>
      )}
    </button>
  )
}

export { buttonVariants }
