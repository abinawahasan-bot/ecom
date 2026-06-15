'use client'

import { useState, type ReactNode } from 'react'
import { ShoppingBag, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCart } from './use-cart'
import type { CartItemInput } from './cart-types'

export type AddToCartButtonVariant = 'primary' | 'secondary' | 'compact' | 'full' | 'icon'
export type AddToCartButtonSize = 'sm' | 'md' | 'lg'

export interface AddToCartButtonProps {
  product: CartItemInput
  quantity?: number
  inCart?: boolean
  disabled?: boolean
  loading?: boolean
  variant?: AddToCartButtonVariant
  size?: AddToCartButtonSize
  showIcon?: boolean
  addLabel?: ReactNode
  addingLabel?: ReactNode
  addedLabel?: ReactNode
  inCartLabel?: ReactNode
  unavailableLabel?: ReactNode
  onAdd?: (input: CartItemInput, quantity: number) => void
  onAddSuccess?: (input: CartItemInput, quantity: number) => void
  onRemove?: (input: CartItemInput) => void
  onToggle?: (input: CartItemInput, next: boolean) => void
  className?: string
}

const DEFAULT_ADD = 'Add to bag'
const DEFAULT_ADDING = 'Adding…'
const DEFAULT_ADDED = 'Added to bag'
const DEFAULT_IN_CART = 'In bag'
const DEFAULT_UNAVAILABLE = 'Unavailable'

const BASE_STYLES =
  'inline-flex items-center justify-center gap-1.5 rounded-sm font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50'

const VARIANT_STYLES: Record<AddToCartButtonVariant, string> = {
  primary: 'bg-ink-900 text-paper-100 hover:bg-ink-800',
  secondary: 'border border-ink-900 text-ink-900 hover:bg-ink-900 hover:text-paper-100',
  compact: 'border border-stone-300 bg-paper-50 text-ink-700 hover:border-ink-900 hover:text-ink-900',
  full: 'w-full bg-ink-900 text-paper-100 hover:bg-ink-800',
  icon: 'h-9 w-9 bg-paper-50 text-ink-700 border border-stone-300 hover:border-ink-900 hover:text-ink-900',
}

const SIZE_STYLES: Record<AddToCartButtonSize, string> = {
  sm: 'h-9 px-3 text-2xs',
  md: 'h-11 px-5 text-xs',
  lg: 'h-12 px-6 text-xs',
}

const ICON_SIZE: Record<AddToCartButtonSize, string> = {
  sm: 'h-3.5 w-3.5',
  md: 'h-4 w-4',
  lg: 'h-4 w-4',
}

export function AddToCartButton({
  product,
  quantity = 1,
  inCart: controlledInCart,
  disabled = false,
  loading: controlledLoading = false,
  variant = 'primary',
  size = 'md',
  showIcon = true,
  addLabel,
  addingLabel,
  addedLabel,
  inCartLabel,
  unavailableLabel,
  onAdd,
  onAddSuccess,
  onRemove,
  onToggle,
  className,
}: AddToCartButtonProps): React.ReactElement {
  const cart = useCart()
  const [internalLoading, setInternalLoading] = useState(false)
  const [justAdded, setJustAdded] = useState(false)

  const isControlled = controlledInCart !== undefined
  const inCart = isControlled ? controlledInCart : cart.isInCart(`cart-${product.productId}-${product.variantId}`)
  const loading = controlledLoading || internalLoading
  const outOfStock = product.inStock === false

  const handleClick = () => {
    if (disabled || loading || outOfStock) return
    if (isControlled) {
      onToggle?.(product, !inCart)
      return
    }
    if (inCart) {
      cart.remove(`cart-${product.productId}-${product.variantId}`)
      onRemove?.(product)
      onToggle?.(product, false)
      setJustAdded(false)
      return
    }
    setInternalLoading(true)
    onAdd?.(product, quantity)
    const result = cart.add({ ...product, quantity })
    if (result === 'added' || result === 'merged') {
      onAddSuccess?.(product, quantity)
      setJustAdded(true)
      window.setTimeout(() => setJustAdded(false), 1800)
    }
    onToggle?.(product, true)
    setInternalLoading(false)
  }

  const finalAddLabel = addLabel ?? DEFAULT_ADD
  const finalAddingLabel = addingLabel ?? DEFAULT_ADDING
  const finalAddedLabel = addedLabel ?? DEFAULT_ADDED
  const finalInCartLabel = inCartLabel ?? DEFAULT_IN_CART
  const finalUnavailableLabel = unavailableLabel ?? DEFAULT_UNAVAILABLE

  let label: ReactNode = finalAddLabel
  if (outOfStock) label = finalUnavailableLabel
  else if (loading) label = finalAddingLabel
  else if (justAdded) label = finalAddedLabel
  else if (inCart) label = finalInCartLabel

  const icon = outOfStock ? null : loading ? null : justAdded || inCart ? (
    <Check className={ICON_SIZE[size]} aria-hidden="true" />
  ) : showIcon ? (
    <ShoppingBag className={ICON_SIZE[size]} aria-hidden="true" />
  ) : null

  const ariaLabel = outOfStock
    ? `${product.name} is unavailable`
    : inCart
      ? `Remove ${product.name} from bag`
      : `Add ${product.name} to bag`

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleClick}
        disabled={disabled || loading || outOfStock}
        aria-busy={loading || undefined}
        aria-label={ariaLabel}
        aria-pressed={inCart}
        className={cn(BASE_STYLES, VARIANT_STYLES.icon, className)}
      >
        {icon ?? <ShoppingBag className={ICON_SIZE[size]} aria-hidden="true" />}
      </button>
    )
  }

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={disabled || loading || outOfStock}
      aria-busy={loading || undefined}
      aria-label={ariaLabel}
      aria-pressed={inCart}
      className={cn(BASE_STYLES, VARIANT_STYLES[variant], SIZE_STYLES[size], className)}
    >
      {icon}
      <span>{label}</span>
    </button>
  )
}
