'use client'

import { useState, type ReactNode } from 'react'
import { Trash2, X } from 'lucide-react'
import { ConfirmModal } from '@/components/ui/modal'
import { cn } from '@/lib/utils'
import { useCart } from './use-cart'

export type RemoveFromCartVariant = 'icon' | 'text' | 'compact' | 'inline'

export interface RemoveFromCartButtonProps {
  lineId: string
  productName?: string
  variant?: RemoveFromCartVariant
  showIcon?: boolean
  confirm?: boolean
  confirmTitle?: ReactNode
  confirmMessage?: ReactNode
  removeLabel?: string
  className?: string
  onRemove?: (lineId: string) => void
}

const DEFAULT_CONFIRM_TITLE = 'Remove from bag?'
const DEFAULT_CONFIRM_MESSAGE = 'This item will be removed from your shopping bag.'

export function RemoveFromCartButton({
  lineId,
  productName,
  variant = 'text',
  showIcon = true,
  confirm = false,
  confirmTitle,
  confirmMessage,
  removeLabel = 'Remove',
  className,
  onRemove,
}: RemoveFromCartButtonProps): React.ReactElement {
  const cart = useCart()
  const [open, setOpen] = useState(false)
  const stop = (e: React.MouseEvent) => {
    e.stopPropagation()
  }
  const handleRemove = (e?: React.MouseEvent) => {
    if (e) stop(e)
    if (confirm) {
      setOpen(true)
      return
    }
    cart.remove(lineId)
    onRemove?.(lineId)
  }

  const ariaLabel = productName ? `Remove ${productName} from bag` : removeLabel

  const baseStyles =
    'inline-flex items-center justify-center gap-1.5 rounded-sm font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2'

  if (variant === 'icon') {
    return (
      <>
        <button
          type="button"
          onClick={handleRemove}
          aria-label={ariaLabel}
          className={cn(
            baseStyles,
            'h-9 w-9 border border-stone-300 bg-paper-50 text-ink-500 hover:border-ember-600 hover:text-ember-700',
            className,
          )}
        >
          {showIcon ? <Trash2 className="h-4 w-4" aria-hidden="true" /> : <X className="h-4 w-4" aria-hidden="true" />}
        </button>
        {confirm ? (
          <ConfirmModal
            open={open}
            onOpenChange={setOpen}
            title={confirmTitle ?? DEFAULT_CONFIRM_TITLE}
            body={confirmMessage ?? DEFAULT_CONFIRM_MESSAGE}
            confirmText="Remove"
            cancelText="Cancel"
            destructive
            onConfirm={() => {
              cart.remove(lineId)
              onRemove?.(lineId)
            }}
          />
        ) : null}
      </>
    )
  }

  if (variant === 'compact') {
    return (
      <>
        <button
          type="button"
          onClick={handleRemove}
          aria-label={ariaLabel}
          className={cn(
            baseStyles,
            'h-8 border border-stone-300 bg-paper-50 px-3 text-2xs text-ink-700 hover:border-ember-600 hover:text-ember-700',
            className,
          )}
        >
          {showIcon ? <Trash2 className="h-3 w-3" aria-hidden="true" /> : null}
          <span>{removeLabel}</span>
        </button>
        {confirm ? (
          <ConfirmModal
            open={open}
            onOpenChange={setOpen}
            title={confirmTitle ?? DEFAULT_CONFIRM_TITLE}
            body={confirmMessage ?? DEFAULT_CONFIRM_MESSAGE}
            confirmText="Remove"
            cancelText="Cancel"
            destructive
            onConfirm={() => {
              cart.remove(lineId)
              onRemove?.(lineId)
            }}
          />
        ) : null}
      </>
    )
  }

  if (variant === 'inline') {
    return (
      <>
        <button
          type="button"
          onClick={handleRemove}
          aria-label={ariaLabel}
          className={cn(
            'text-xs font-medium uppercase tracking-wider text-ink-700 underline-offset-4 transition-colors hover:text-ember-700 hover:underline focus:outline-none focus-visible:underline',
            className,
          )}
        >
          {removeLabel}
        </button>
        {confirm ? (
          <ConfirmModal
            open={open}
            onOpenChange={setOpen}
            title={confirmTitle ?? DEFAULT_CONFIRM_TITLE}
            body={confirmMessage ?? DEFAULT_CONFIRM_MESSAGE}
            confirmText="Remove"
            cancelText="Cancel"
            destructive
            onConfirm={() => {
              cart.remove(lineId)
              onRemove?.(lineId)
            }}
          />
        ) : null}
      </>
    )
  }

  return (
    <>
      <button
        type="button"
        onClick={handleRemove}
        aria-label={ariaLabel}
        className={cn(
          baseStyles,
          'h-9 px-3 text-xs text-ink-700 hover:text-ember-700',
          className,
        )}
      >
        {showIcon ? <Trash2 className="h-3.5 w-3.5" aria-hidden="true" /> : null}
        <span>{removeLabel}</span>
      </button>
      {confirm ? (
        <ConfirmModal
          open={open}
          onOpenChange={setOpen}
          title={confirmTitle ?? DEFAULT_CONFIRM_TITLE}
          body={confirmMessage ?? DEFAULT_CONFIRM_MESSAGE}
          confirmText="Remove"
          cancelText="Cancel"
          destructive
          onConfirm={() => {
            cart.remove(lineId)
            onRemove?.(lineId)
          }}
        />
      ) : null}
    </>
  )
}

export interface BulkRemoveFromCartButtonProps {
  lineIds: string[]
  count: number
  confirm?: boolean
  className?: string
  onRemove?: (lineIds: string[]) => void
}

export function BulkRemoveFromCartButton({
  lineIds,
  count,
  confirm = true,
  className,
  onRemove,
}: BulkRemoveFromCartButtonProps): React.ReactElement | null {
  const cart = useCart()
  const [open, setOpen] = useState(false)
  if (count === 0) return null

  const handleClick = () => {
    if (confirm) {
      setOpen(true)
      return
    }
    cart.removeMany(lineIds)
    onRemove?.(lineIds)
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        disabled={lineIds.length === 0}
        className={cn(
          'inline-flex h-9 items-center justify-center gap-1.5 rounded-sm border border-ember-600 bg-paper-50 px-3 text-xs font-medium uppercase tracking-wider text-ember-700 transition-colors hover:bg-ember-600 hover:text-paper-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ember-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
          className,
        )}
        aria-label={`Remove ${count} selected items`}
      >
        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Remove {count}</span>
      </button>
      {confirm ? (
        <ConfirmModal
          open={open}
          onOpenChange={setOpen}
          title="Remove selected items?"
          body={`This will remove ${count} ${count === 1 ? 'item' : 'items'} from your bag.`}
          confirmText="Remove"
          cancelText="Cancel"
          destructive
          onConfirm={() => {
            cart.removeMany(lineIds)
            onRemove?.(lineIds)
          }}
        />
      ) : null}
    </>
  )
}
