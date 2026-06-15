'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { Heart, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useWishlist } from './use-wishlist'
import type { WishlistItemInput } from './wishlist-types'

export type AddToWishlistVariant = 'icon' | 'icon-sm' | 'icon-lg' | 'full' | 'compact' | 'inline'

export interface AddToWishlistButtonProps {
  product: WishlistItemInput
  variant?: AddToWishlistVariant
  inWishlist?: boolean
  defaultInWishlist?: boolean
  onAdd?: (productId: string) => void
  onRemove?: (productId: string) => void
  onToggle?: (productId: string, inWishlist: boolean) => void
  disabled?: boolean
  loading?: boolean
  showLabel?: boolean
  labelWhenAdd?: string
  labelWhenRemove?: string
  className?: string
  iconClassName?: string
  trigger?: ReactNode
}

const variantStyles: Record<AddToWishlistVariant, string> = {
  icon: 'h-10 w-10 rounded-full bg-paper-50/90 backdrop-blur-sm text-ink-700 hover:bg-paper-50 hover:text-ink-900',
  'icon-sm': 'h-8 w-8 rounded-full bg-paper-50/90 backdrop-blur-sm text-ink-700 hover:bg-paper-50 hover:text-ink-900',
  'icon-lg': 'h-12 w-12 rounded-full bg-paper-50 text-ink-700 hover:bg-paper-100',
  full: 'h-11 px-4 rounded-sm border border-ink-900 text-ink-900 hover:bg-ink-900 hover:text-paper-100',
  compact: 'h-9 px-3 rounded-sm border border-stone-300 text-ink-700 hover:border-ink-900 hover:text-ink-900',
  inline: 'h-auto px-0 text-ink-700 hover:text-ink-900 underline-offset-4 hover:underline',
}

const activeVariantStyles: Record<AddToWishlistVariant, string> = {
  icon: 'text-ember-600',
  'icon-sm': 'text-ember-600',
  'icon-lg': 'bg-ember-50 text-ember-700 hover:bg-ember-100',
  full: 'bg-ink-900 text-paper-100 hover:bg-ink-800',
  compact: 'border-ink-900 text-ink-900 bg-paper-200',
  inline: 'text-ember-700',
}

const filledHeart: Record<AddToWishlistVariant, boolean> = {
  icon: true,
  'icon-sm': true,
  'icon-lg': true,
  full: false,
  compact: false,
  inline: false,
}

export function AddToWishlistButton({
  product,
  variant = 'icon',
  inWishlist: controlledInWishlist,
  defaultInWishlist,
  onAdd,
  onRemove,
  onToggle,
  disabled = false,
  loading = false,
  showLabel = false,
  labelWhenAdd = 'Add to wishlist',
  labelWhenRemove = 'Saved',
  className,
  iconClassName,
}: AddToWishlistButtonProps): React.ReactElement {
  const wishlist = useWishlist()
  const storeHas = wishlist.has(product.productId)
  const [uncontrolled, setUncontrolled] = useState<boolean>(defaultInWishlist ?? storeHas)
  useEffect(() => {
    if (controlledInWishlist === undefined) {
      setUncontrolled(storeHas)
    }
  }, [storeHas, controlledInWishlist])
  const inWishlist = controlledInWishlist ?? uncontrolled
  const isLoading = loading || wishlist.hydrated === false
  const isDisabled = disabled || isLoading

  const handleClick = (e: React.MouseEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (isDisabled) return
    if (controlledInWishlist !== undefined) {
      onToggle?.(product.productId, !inWishlist)
      return
    }
    if (inWishlist) {
      wishlist.remove(product.productId)
      onRemove?.(product.productId)
      onToggle?.(product.productId, false)
      setUncontrolled(false)
    } else {
      const result = wishlist.add(product)
      if (result !== 'exists') {
        onAdd?.(product.productId)
        onToggle?.(product.productId, true)
      }
      setUncontrolled(true)
    }
  }

  const isIconOnly = variant === 'icon' || variant === 'icon-sm' || variant === 'icon-lg'
  const ariaLabel = inWishlist
    ? `Remove ${product.name} from wishlist`
    : `Add ${product.name} to wishlist`
  const showText = showLabel && !isIconOnly
  const fill = inWishlist && filledHeart[variant]

  return (
    <button
      type="button"
      onClick={handleClick}
      disabled={isDisabled}
      aria-pressed={inWishlist}
      aria-label={ariaLabel}
      aria-busy={isLoading || undefined}
      title={ariaLabel}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
        variantStyles[variant],
        inWishlist ? activeVariantStyles[variant] : '',
        showText ? 'text-xs font-medium uppercase tracking-wider' : '',
        className,
      )}
    >
      <Heart
        className={cn(
          variant === 'icon-sm' ? 'h-3.5 w-3.5' : variant === 'icon-lg' ? 'h-5 w-5' : 'h-4 w-4',
          fill ? 'fill-current' : '',
          iconClassName,
        )}
        aria-hidden="true"
      />
      {showText ? (
        <span>{inWishlist ? labelWhenRemove : labelWhenAdd}</span>
      ) : null}
      {inWishlist && variant === 'full' ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : null}
    </button>
  )
}
