'use client'

import { Home, Briefcase, MapPin, Check, Pencil, Trash2 } from 'lucide-react'
import { cn } from '@/lib/utils'
import { formatAddress } from './address-helpers'
import type { Address } from './checkout-types'

export interface AddressCardProps {
  address: Address
  selected?: boolean
  selectable?: boolean
  showActions?: boolean
  defaultBadge?: string
  onSelect?: (address: Address) => void
  onEdit?: (address: Address) => void
  onRemove?: (address: Address) => void
  onSetDefault?: (address: Address) => void
  className?: string
  ariaLabelledBy?: string
}

const LABEL_ICONS = {
  Home: Home,
  Office: Briefcase,
}

function pickIcon(label?: string): React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }> {
  if (!label) return MapPin
  if (LABEL_ICONS[label as keyof typeof LABEL_ICONS]) return LABEL_ICONS[label as keyof typeof LABEL_ICONS]
  return MapPin
}

export function AddressCard({
  address,
  selected = false,
  selectable = false,
  showActions = true,
  defaultBadge = 'Default',
  onSelect,
  onEdit,
  onRemove,
  onSetDefault,
  className,
  ariaLabelledBy,
}: AddressCardProps): React.ReactElement {
  const Icon = pickIcon(address.label)
  const content = (
    <div
      className={cn(
        'flex flex-col gap-2 border p-4 transition-colors',
        selected
          ? 'border-ink-900 bg-paper-100'
          : 'border-stone-200 bg-paper-50 hover:border-stone-300',
        className,
      )}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-700">
          <Icon className="h-3.5 w-3.5" aria-hidden={true} />
          <span>{address.label ?? 'Address'}</span>
          {address.isDefault ? (
            <span className="ml-1 inline-flex items-center gap-1 rounded-sm bg-sage-100 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wider text-sage-700">
              <Check className="h-2.5 w-2.5" aria-hidden={true} />
              {defaultBadge}
            </span>
          ) : null}
        </div>
        {selectable ? (
          <span
            className={cn(
              'inline-flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border-2',
              selected ? 'border-ink-900 bg-ink-900' : 'border-stone-300 bg-paper-50',
            )}
            aria-hidden={true}
          >
            {selected ? <Check className="h-2.5 w-2.5 text-paper-100" /> : null}
          </span>
        ) : null}
      </div>
      <p className="whitespace-pre-line text-sm text-ink-700">
        {formatAddress(address, { multiline: true })}
      </p>
      {showActions ? (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-xs">
          {onSetDefault && !address.isDefault ? (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation()
                onSetDefault(address)
              }}
              className="inline-flex items-center gap-1 text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
            >
              Set as default
            </button>
          ) : null}
          {onEdit ? (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation()
                onEdit(address)
              }}
              className="inline-flex items-center gap-1 text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
              aria-label={`Edit ${address.label ?? 'address'}`}
            >
              <Pencil className="h-3 w-3" aria-hidden={true} />
              Edit
            </button>
          ) : null}
          {onRemove ? (
            <button
              type="button"
              onClick={e => {
                e.stopPropagation()
                onRemove(address)
              }}
              className="inline-flex items-center gap-1 text-ember-700 transition-colors hover:text-ember-800 focus:outline-none focus-visible:underline"
              aria-label={`Remove ${address.label ?? 'address'}`}
            >
              <Trash2 className="h-3 w-3" aria-hidden={true} />
              Remove
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )

  if (selectable && onSelect) {
    return (
      <button
        type="button"
        onClick={() => onSelect(address)}
        aria-pressed={selected}
        aria-labelledby={ariaLabelledBy}
        className="text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
      >
        {content}
      </button>
    )
  }
  return <div aria-labelledby={ariaLabelledBy}>{content}</div>
}
