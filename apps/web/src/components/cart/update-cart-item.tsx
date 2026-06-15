'use client'

import { useState, type ChangeEvent } from 'react'
import { Minus, Plus, Save, X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCart } from './use-cart'
import type { CartItemVariant } from './cart-types'

export interface UpdateCartItemProps {
  lineId: string
  quantity?: number
  minQuantity?: number
  maxQuantity?: number
  variant?: CartItemVariant
  availableVariants?: CartItemVariant[]
  showVariantPicker?: boolean
  variantLabel?: string
  showQuantityStepper?: boolean
  quantityLabel?: string
  readOnly?: boolean
  onQuantityChange?: (lineId: string, quantity: number) => void
  onVariantChange?: (lineId: string, variant: CartItemVariant) => void
  className?: string
}

export function UpdateCartItem({
  lineId,
  quantity: controlledQuantity,
  minQuantity = 1,
  maxQuantity = 99,
  variant: controlledVariant,
  availableVariants,
  showVariantPicker = false,
  variantLabel = 'Size',
  showQuantityStepper = true,
  quantityLabel = 'Quantity',
  readOnly = false,
  onQuantityChange,
  onVariantChange,
  className,
}: UpdateCartItemProps): React.ReactElement {
  const cart = useCart()
  const item = cart.items.find(i => i.id === lineId)
  const [internalQty, setInternalQty] = useState<number>(item?.quantity ?? 1)
  const [pendingVariant, setPendingVariant] = useState<CartItemVariant | null>(null)
  const [editing, setEditing] = useState(false)

  const currentQuantity = controlledQuantity ?? internalQty
  const currentVariant = controlledVariant ?? pendingVariant ?? item?.variant

  const handleQty = (next: number) => {
    const clamped = Math.max(minQuantity, Math.min(maxQuantity, next))
    if (controlledQuantity === undefined) {
      setInternalQty(clamped)
    }
    if (item) {
      cart.updateQuantity(item.id, clamped)
    }
    onQuantityChange?.(lineId, clamped)
  }

  const handleInput = (e: ChangeEvent<HTMLInputElement>) => {
    const v = Number.parseInt(e.target.value, 10)
    if (Number.isNaN(v)) return
    handleQty(v)
  }

  const handleVariantChange = (e: ChangeEvent<HTMLSelectElement>) => {
    const nextId = e.target.value
    const next = availableVariants?.find(v => v.id === nextId)
    if (!next || !item) return
    setPendingVariant(next)
    setEditing(true)
  }

  const handleConfirmVariant = () => {
    if (!item || !pendingVariant) return
    cart.updateVariant(item.id, pendingVariant.id, pendingVariant)
    onVariantChange?.(item.id, pendingVariant)
    setEditing(false)
    setPendingVariant(null)
  }

  const handleCancelVariant = () => {
    setEditing(false)
    setPendingVariant(null)
  }

  return (
    <div className={cn('flex flex-col gap-3', className)} role="group" aria-label="Update cart line">
      {showVariantPicker && availableVariants && availableVariants.length > 0 ? (
        <div className="flex flex-col gap-1.5">
          <label
            htmlFor={`update-variant-${lineId}`}
            className="text-2xs font-semibold uppercase tracking-widest text-ink-500"
          >
            {variantLabel}
          </label>
          <div className="flex items-center gap-2">
            <select
              id={`update-variant-${lineId}`}
              value={currentVariant?.id ?? ''}
              onChange={handleVariantChange}
              disabled={readOnly}
              className="h-10 flex-1 appearance-none rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {availableVariants.map(v => (
                <option key={v.id} value={v.id}>
                  {v.label}: {v.value}
                </option>
              ))}
            </select>
            {editing ? (
              <>
                <button
                  type="button"
                  onClick={handleConfirmVariant}
                  aria-label="Confirm variant change"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-sm bg-ink-900 text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  <Save className="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={handleCancelVariant}
                  aria-label="Cancel variant change"
                  className="inline-flex h-10 w-10 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </>
            ) : null}
          </div>
          {editing ? (
            <p className="text-2xs uppercase tracking-widest text-ember-700" role="status">
              Pending variant change — confirm to apply
            </p>
          ) : null}
        </div>
      ) : null}
      {showQuantityStepper ? (
        <div className="flex flex-col gap-1.5">
          <span className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
            {quantityLabel}
          </span>
          <div
            className="inline-flex w-fit items-center rounded-sm border border-stone-300 bg-paper-50"
            role="group"
            aria-label={`${quantityLabel} stepper`}
          >
            <button
              type="button"
              onClick={() => handleQty(currentQuantity - 1)}
              disabled={readOnly || currentQuantity <= minQuantity}
              aria-label="Decrease quantity"
              className="flex h-10 w-10 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Minus className="h-4 w-4" aria-hidden="true" />
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={minQuantity}
              max={maxQuantity}
              value={currentQuantity}
              onChange={handleInput}
              disabled={readOnly}
              aria-label={quantityLabel}
              className="h-10 w-14 border-x border-stone-300 bg-paper-50 text-center text-sm text-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed"
            />
            <button
              type="button"
              onClick={() => handleQty(currentQuantity + 1)}
              disabled={readOnly || currentQuantity >= maxQuantity}
              aria-label="Increase quantity"
              className="flex h-10 w-10 items-center justify-center text-ink-700 transition-colors hover:bg-paper-200 disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      ) : null}
    </div>
  )
}
