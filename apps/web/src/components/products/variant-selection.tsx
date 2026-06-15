'use client'

import { useId, useMemo, useState } from 'react'
import { Check, X as XIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface ProductVariantOption {
  id: string
  label: string
  value: string
  swatch?: string
  swatchSecondary?: string
  image?: { src: string; alt: string }
  priceModifier?: number
  inStock?: boolean
  lowStock?: boolean
  availableCount?: number
  description?: string
}

export interface ProductVariantGroup {
  id: string
  name: string
  displayName?: string
  type?: 'color' | 'size' | 'material' | 'dropdown' | 'swatch'
  options: ProductVariantOption[]
  selectedId?: string
  hrefForOption?: (option: ProductVariantOption) => string | undefined
}

export interface ProductVariantSelection {
  groupId: string
  optionId: string
}

export interface VariantSelectionProps {
  groups: ProductVariantGroup[]
  selected?: ProductVariantSelection[]
  onChange?: (selections: ProductVariantSelection[]) => void
  renderOptionLabel?: (
    group: ProductVariantGroup,
    option: ProductVariantOption,
  ) => React.ReactNode
  showOutOfStockOptions?: boolean
  className?: string
  labelClassName?: string
  dense?: boolean
}

function isSelectable(
  option: ProductVariantOption,
  showOutOfStockOptions: boolean,
): boolean {
  if (option.inStock === false && !showOutOfStockOptions) return false
  return true
}

function nextSelection(
  prev: ProductVariantSelection[],
  groupId: string,
  optionId: string,
): ProductVariantSelection[] {
  const next = prev.filter(s => s.groupId !== groupId)
  next.push({ groupId, optionId })
  return next
}

export function VariantSelection({
  groups,
  selected = [],
  onChange,
  renderOptionLabel,
  showOutOfStockOptions = true,
  className,
  labelClassName,
  dense = false,
}: VariantSelectionProps): React.ReactElement {
  const reactId = useId()
  const [internal, setInternal] = useState<ProductVariantSelection[]>(selected)

  const merged = useMemo(() => {
    if (selected.length > 0) return selected
    return groups
      .filter(g => g.selectedId)
      .map(g => ({ groupId: g.id, optionId: g.selectedId as string }))
  }, [selected, groups])

  const value = selected.length > 0 ? selected : internal.length > 0 ? internal : merged
  const valueByGroup = useMemo(() => {
    const map = new Map<string, string>()
    for (const v of value) map.set(v.groupId, v.optionId)
    return map
  }, [value])

  const commit = (groupId: string, optionId: string) => {
    const next = nextSelection(value, groupId, optionId)
    setInternal(next)
    onChange?.(next)
  }

  return (
    <div
      data-testid="variant-selection"
      role="group"
      aria-label="Product variants"
      className={cn('flex w-full flex-col gap-5', className)}
    >
      {groups.map(group => {
        const groupValue = valueByGroup.get(group.id) ?? group.selectedId ?? group.options[0]?.id
        const groupLabel = group.displayName ?? group.name
        const groupId = `${reactId}-group-${group.id}`
        return (
          <fieldset key={group.id} className="flex flex-col gap-2">
            <legend
              className={cn(
                'flex items-baseline gap-2 text-2xs font-medium uppercase tracking-wider text-ink-700',
                labelClassName,
              )}
            >
              <span>{groupLabel}</span>
              {groupValue ? (
                <span className="text-ink-500 normal-case tracking-normal">
                  {group.options.find(o => o.id === groupValue)?.label}
                </span>
              ) : null}
            </legend>

            {group.type === 'color' || group.type === 'swatch' ? (
              <div role="radiogroup" aria-label={groupLabel} className="flex flex-wrap gap-2">
                {group.options.map(option => {
                  const isSelected = option.id === groupValue
                  const swatchStyle = option.swatchSecondary
                    ? {
                        backgroundImage: `linear-gradient(135deg, ${option.swatch ?? '#fff'} 50%, ${option.swatchSecondary} 50%)`,
                      }
                    : { backgroundColor: option.swatch ?? '#e5e5e5' }
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={option.description ?? option.label}
                      title={option.description ?? option.label}
                      disabled={!isSelectable(option, showOutOfStockOptions)}
                      onClick={() => commit(group.id, option.id)}
                      data-testid={`variant-${group.id}-${option.id}`}
                      className={cn(
                        'relative h-10 w-10 overflow-hidden rounded-full border-2 transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
                        isSelected
                          ? 'border-ink-900 ring-2 ring-offset-2 ring-ink-900'
                          : 'border-stone-200 hover:border-stone-400',
                        !isSelectable(option, showOutOfStockOptions) ? 'opacity-40' : '',
                      )}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute inset-0.5 rounded-full"
                        style={swatchStyle}
                      />
                      {option.inStock === false ? (
                        <span className="absolute inset-0 flex items-center justify-center text-paper-50 mix-blend-difference">
                          <XIcon className="h-4 w-4" aria-hidden="true" />
                        </span>
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ) : group.type === 'size' || group.type === 'material' ? (
              <div role="radiogroup" aria-label={groupLabel} className="flex flex-wrap gap-2">
                {group.options.map(option => {
                  const isSelected = option.id === groupValue
                  const isOOS = option.inStock === false
                  const isLow = option.lowStock === true
                  return (
                    <button
                      key={option.id}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      aria-label={`${option.label}${isOOS ? ' (out of stock)' : isLow ? ' (low stock)' : ''}`}
                      disabled={!isSelectable(option, showOutOfStockOptions)}
                      onClick={() => commit(group.id, option.id)}
                      data-testid={`variant-${group.id}-${option.id}`}
                      className={cn(
                        'relative inline-flex items-center justify-center rounded-sm border px-3 text-sm font-medium transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                        dense ? 'h-9 min-w-[3rem]' : 'h-11 min-w-[3.5rem]',
                        isSelected
                          ? 'border-ink-900 bg-ink-900 text-paper-50'
                          : isOOS
                            ? 'border-stone-200 bg-paper-200 text-ink-500 line-through'
                            : 'border-stone-300 bg-paper-50 text-ink-900 hover:border-ink-900',
                      )}
                    >
                      {renderOptionLabel ? renderOptionLabel(group, option) : option.label}
                      {isLow && !isOOS ? (
                        <span className="absolute -right-1 -top-1 inline-flex h-2 w-2 rounded-full bg-ember-600" aria-hidden="true" />
                      ) : null}
                    </button>
                  )
                })}
              </div>
            ) : (
              <div>
                <label className="sr-only" htmlFor={groupId}>
                  {groupLabel}
                </label>
                <select
                  id={groupId}
                  value={groupValue ?? ''}
                  onChange={e => commit(group.id, e.target.value)}
                  className="h-11 w-full rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
                >
                  {group.options.map(option => (
                    <option
                      key={option.id}
                      value={option.id}
                      disabled={!isSelectable(option, showOutOfStockOptions)}
                    >
                      {option.label}
                      {option.inStock === false ? ' (Out of stock)' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {groupValue ? (
              (() => {
                const sel = group.options.find(o => o.id === groupValue)
                if (!sel) return null
                return (
                  <p className="text-xs text-ink-500" aria-live="polite">
                    {sel.inStock === false
                      ? 'Out of stock — sign up to be notified'
                      : sel.availableCount !== undefined
                        ? `${sel.availableCount} in stock`
                        : sel.description}
                  </p>
                )
              })()
            ) : null}
          </fieldset>
        )
      })}

      <div className="sr-only" aria-live="polite" data-testid="variant-live">
        {value.length > 0
          ? `Variants selected: ${value
              .map(v => groups.find(g => g.id === v.groupId)?.options.find(o => o.id === v.optionId)?.label)
              .filter(Boolean)
              .join(', ')}`
          : ''}
      </div>
    </div>
  )
}

export interface QuantityStepperProps {
  value: number
  min?: number
  max?: number
  onChange?: (value: number) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  label?: string
  className?: string
  id?: string
}

export function QuantityStepper({
  value,
  min = 1,
  max = 99,
  onChange,
  disabled = false,
  size = 'md',
  label = 'Quantity',
  className,
  id,
}: QuantityStepperProps): React.ReactElement {
  const reactId = useId()
  const inputId = id ?? `${reactId}-qty`
  const set = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next))
    if (clamped !== value) onChange?.(clamped)
  }
  const heightClass = size === 'sm' ? 'h-9' : size === 'lg' ? 'h-14' : 'h-11'
  const iconClass = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'

  return (
    <div
      data-testid="quantity-stepper"
      role="group"
      aria-label={label}
      className={cn('inline-flex items-center gap-1.5', className)}
    >
      <button
        type="button"
        onClick={() => set(value - 1)}
        disabled={disabled || value <= min}
        aria-label={`Decrease ${label.toLowerCase()}`}
        className={cn(
          'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:opacity-50',
          heightClass,
          size === 'sm' ? 'w-9' : size === 'lg' ? 'w-14' : 'w-11',
        )}
      >
        <span className={cn('leading-none', iconClass)} aria-hidden="true">−</span>
      </button>
      <label htmlFor={inputId} className="sr-only">
        {label}
      </label>
      <input
        id={inputId}
        type="number"
        inputMode="numeric"
        min={min}
        max={max}
        value={value}
        disabled={disabled}
        onChange={e => {
          const n = parseInt(e.target.value, 10)
          if (!Number.isNaN(n)) set(n)
        }}
        className={cn(
          'w-14 rounded-sm border border-stone-300 bg-paper-50 text-center text-sm font-medium text-ink-900 focus:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:opacity-50',
          heightClass,
        )}
        aria-live="polite"
      />
      <button
        type="button"
        onClick={() => set(value + 1)}
        disabled={disabled || value >= max}
        aria-label={`Increase ${label.toLowerCase()}`}
        className={cn(
          'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 disabled:opacity-50',
          heightClass,
          size === 'sm' ? 'w-9' : size === 'lg' ? 'w-14' : 'w-11',
        )}
      >
        <span className={cn('leading-none', iconClass)} aria-hidden="true">+</span>
      </button>
    </div>
  )
}

export interface VariantMatch {
  groupId: string
  optionId: string
}

export function isVariantAvailable(
  matches: VariantMatch[],
  options: ProductVariantOption[],
): boolean {
  const ids = new Set(matches.map(m => m.optionId))
  return options.some(o => ids.has(o.id) && o.inStock !== false)
}

export function findOption(groups: ProductVariantGroup[], groupId: string, optionId: string): ProductVariantOption | undefined {
  return groups.find(g => g.id === groupId)?.options.find(o => o.id === optionId)
}

export { Check }
