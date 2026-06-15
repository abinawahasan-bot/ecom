'use client'

import { useState, type ReactNode } from 'react'
import { Trash2, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { ConfirmModal } from '@/components/ui/modal'
import { useWishlist } from './use-wishlist'

export type RemoveFromWishlistVariant = 'icon' | 'text' | 'compact' | 'inline'

export interface RemoveFromWishlistButtonProps {
  productId: string
  productName?: string
  variant?: RemoveFromWishlistVariant
  confirm?: boolean
  confirmTitle?: string
  confirmMessage?: string
  onRemove?: (productId: string) => void
  className?: string
  iconClassName?: string
  removeLabel?: string
  showIcon?: boolean
}

const variantStyles: Record<RemoveFromWishlistVariant, string> = {
  icon: 'h-9 w-9 rounded-full text-ink-500 hover:bg-ember-50 hover:text-ember-700',
  text: 'h-9 px-3 rounded-sm text-ink-700 hover:text-ember-700',
  compact: 'h-8 px-2.5 rounded-sm border border-stone-300 text-ink-700 hover:border-ember-600 hover:text-ember-700',
  inline: 'h-auto px-0 text-ink-700 hover:text-ember-700 underline-offset-4 hover:underline',
}

export function RemoveFromWishlistButton({
  productId,
  productName,
  variant = 'icon',
  confirm = false,
  confirmTitle = 'Remove from wishlist?',
  confirmMessage,
  onRemove,
  className,
  iconClassName,
  removeLabel = 'Remove',
  showIcon = true,
}: RemoveFromWishlistButtonProps): React.ReactElement {
  const wishlist = useWishlist()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (confirm) {
      setOpen(true)
      return
    }
    performRemove()
  }

  const performRemove = () => {
    setBusy(true)
    wishlist.remove(productId)
    onRemove?.(productId)
    setBusy(false)
    setOpen(false)
  }

  const isIconOnly = variant === 'icon'
  const label = productName ? `Remove ${productName}` : 'Remove from wishlist'

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={busy}
        aria-busy={busy || undefined}
        aria-label={label}
        title={label}
        className={cn(
          'inline-flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          variantStyles[variant],
          variant === 'text' || variant === 'compact' || variant === 'inline' ? 'text-xs font-medium uppercase tracking-wider' : '',
          className,
        )}
      >
        {showIcon ? (
          variant === 'inline' ? (
            <X className={cn('h-3.5 w-3.5', iconClassName)} aria-hidden="true" />
          ) : (
            <Trash2
              className={cn(
                'h-4 w-4',
                iconClassName,
              )}
              aria-hidden="true"
            />
          )
        ) : null}
        {!isIconOnly ? <span>{removeLabel}</span> : null}
      </button>
      {confirm ? (
        <ConfirmModal
          open={open}
          onOpenChange={setOpen}
          title={confirmTitle}
          {...(confirmMessage ? { description: confirmMessage } : {})}
          confirmLabel="Remove"
          cancelLabel="Keep"
          destructive
          onConfirm={performRemove}
          confirmLoading={busy}
        />
      ) : null}
    </>
  )
}

export interface BulkRemoveFromWishlistProps {
  productIds: string[]
  onRemove?: (removedIds: string[]) => void
  trigger?: ReactNode
  triggerLabel?: string
  triggerVariant?: 'primary' | 'outline' | 'ghost' | 'link'
  className?: string
}

export function BulkRemoveFromWishlist({
  productIds,
  onRemove,
  trigger,
  triggerLabel = 'Remove selected',
  triggerVariant = 'outline',
  className,
}: BulkRemoveFromWishlistProps): React.ReactElement {
  const wishlist = useWishlist()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const count = productIds.length

  const handleClick = () => {
    if (count === 0) return
    setOpen(true)
  }

  const performRemove = () => {
    setBusy(true)
    wishlist.removeMany(productIds)
    onRemove?.(productIds)
    setBusy(false)
    setOpen(false)
  }

  const triggerStyles: Record<NonNullable<BulkRemoveFromWishlistProps['triggerVariant']>, string> = {
    primary: 'bg-ember-600 text-paper-50 hover:bg-ember-700',
    outline: 'border border-stone-300 bg-paper-50 text-ink-900 hover:border-ember-600 hover:text-ember-700',
    ghost: 'text-ink-700 hover:bg-paper-200 hover:text-ink-900',
    link: 'text-ink-700 hover:text-ember-700 underline-offset-4 hover:underline px-0 h-auto',
  }

  const baseClass =
    'inline-flex items-center justify-center gap-1.5 h-9 px-3 rounded-sm text-xs font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'

  return (
    <>
      {trigger ? (
        <span onClick={handleClick} className={className}>
          {trigger}
        </span>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          disabled={count === 0}
          className={cn(baseClass, triggerStyles[triggerVariant], className)}
        >
          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
          {triggerLabel}
          {count > 0 ? <span className="ml-1 text-2xs">({count})</span> : null}
        </button>
      )}
      <ConfirmModal
        open={open}
        onOpenChange={setOpen}
        title={`Remove ${count} item${count === 1 ? '' : 's'} from wishlist?`}
        description="This won't affect any saved items in your account."
        confirmLabel="Remove"
        cancelLabel="Keep"
        destructive
        onConfirm={performRemove}
        confirmLoading={busy}
      />
    </>
  )
}
