'use client'

import React, { useId, useState, type ReactNode } from 'react'
import * as SelectPrimitive from '@radix-ui/react-select'
import { Check, ChevronDown, ChevronUp, Loader2, Search, X } from 'lucide-react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

export interface SelectOption<V extends string = string> {
  value: V
  label: string
  description?: string
  disabled?: boolean
}

export interface SelectGroup<V extends string = string> {
  label: string
  options: SelectOption<V>[]
}

type SelectSize = NonNullable<VariantProps<typeof triggerVariants>['size']>

export interface SelectProps<V extends string = string> {
  label?: string
  hint?: string
  error?: string
  required?: boolean
  placeholder?: string
  size?: SelectSize
  tone?: 'default' | 'error'
  disabled?: boolean
  loading?: boolean
  clearable?: boolean
  onClear?: () => void
  searchable?: boolean
  searchPlaceholder?: string
  triggerClassName?: string
  contentClassName?: string
  containerClassName?: string
  emptyMessage?: string
  startIcon?: ReactNode
  value?: V
  defaultValue?: V
  onValueChange?: (value: V) => void
  options?: SelectOption<V>[]
  groups?: SelectGroup<V>[]
  children?: ReactNode
  id?: string
  name?: string
  'aria-label'?: string
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  ref?: React.Ref<HTMLButtonElement>
}

const triggerVariants = cva(
  'flex w-full items-center justify-between gap-2 rounded-sm border bg-paper-50 px-3 text-sm text-ink-900 transition-colors focus:outline-none focus:ring-1 disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 [&>span]:text-left',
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

const itemStyles =
  'relative flex w-full cursor-default select-none items-center gap-2 rounded-sm py-1.5 pl-8 pr-2 text-sm outline-none focus:bg-paper-200 focus:text-ink-900 data-[disabled]:pointer-events-none data-[disabled]:opacity-50'

function filterChildren(children: React.ReactNode, searchValue: string): React.ReactNode {
  if (!searchValue.trim()) return children
  const lower = searchValue.toLowerCase()
  return React.Children.toArray(children).flatMap((child): React.ReactNode[] => {
    if (!React.isValidElement(child)) return [child]
    const childType = (child.type as { displayName?: string; name?: string }).displayName
      ?? (child.type as { name?: string }).name
      ?? ''
    const isGroup = childType.includes('Group') || childType === 'SelectGroup'
    const isItem = childType.includes('Item') || childType === 'SelectItem'
    if (isGroup) {
      const groupProps = child.props as { children?: React.ReactNode }
      const filtered = filterChildren(groupProps.children, searchValue)
      return React.Children.count(filtered) > 0
        ? [React.cloneElement(child as React.ReactElement, { children: filtered } as never)]
        : []
    }
    if (isItem) {
      const itemProps = child.props as {
        children?: React.ReactNode
        value?: string
        'data-search-text'?: string
      }
      const explicitText = itemProps['data-search-text']
      const text = (explicitText ?? React.Children.toArray(itemProps.children ?? [])
        .map(c => (typeof c === 'string' ? c : ''))
        .join(' ')).toLowerCase()
      return text.includes(lower) ? [child] : []
    }
    return [child]
  })
}

export function Select<V extends string = string>(props: SelectProps<V>): React.ReactElement {
  const {
    label,
    hint,
    error,
    required,
    placeholder = 'Select an option',
    size = 'md',
    tone,
    disabled,
    loading,
    clearable,
    onClear,
    searchable,
    searchPlaceholder,
    triggerClassName,
    contentClassName,
    containerClassName,
    emptyMessage,
    startIcon,
    value,
    defaultValue,
    onValueChange,
    options,
    groups,
    children,
    id,
    open,
    defaultOpen,
    onOpenChange,
    ref,
  } = props
  const generatedId = useId()
  const selectId = id ?? generatedId
  const [search, setSearch] = useState('')
  const computedTone: 'default' | 'error' = error ? 'error' : (tone ?? 'default')
  const describedBy: string[] = []
  if (hint && !error) describedBy.push(`${selectId}-hint`)
  if (error) describedBy.push(`${selectId}-error`)

  const renderOptions = (groupOptions: SelectOption<V>[]) =>
    groupOptions.map(option => (
      <SelectPrimitive.Item
        key={option.value}
        value={option.value}
        data-search-text={option.label}
        {...(option.disabled !== undefined ? { disabled: option.disabled } : {})}
        className={itemStyles}
      >
        <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center">
          <SelectPrimitive.ItemIndicator>
            <Check className="h-3.5 w-3.5 text-ink-900" aria-hidden="true" />
          </SelectPrimitive.ItemIndicator>
        </span>
        <SelectPrimitive.ItemText>{option.label}</SelectPrimitive.ItemText>
        {option.description ? (
          <span className="ml-auto text-xs text-ink-500">{option.description}</span>
        ) : null}
      </SelectPrimitive.Item>
    ))

  const handleClear = (e: React.MouseEvent) => {
    e.stopPropagation()
    onClear?.()
  }
  const showClear = Boolean(clearable && value !== undefined && value !== '')

  return (
    <div className={cn('w-full', containerClassName)}>
      {label ? (
        <label htmlFor={selectId} className="label flex items-center gap-1">
          <span>{label}</span>
          {required ? (
            <span aria-hidden="true" className="text-ember-600">
              *
            </span>
          ) : null}
        </label>
      ) : null}
      <SelectPrimitive.Root
        {...(value !== undefined ? { value } : {})}
        {...(defaultValue !== undefined ? { defaultValue } : {})}
        {...(open !== undefined ? { open } : {})}
        {...(defaultOpen !== undefined ? { defaultOpen } : {})}
        {...(onValueChange ? { onValueChange: (v: string) => onValueChange(v as V) } : {})}
        {...(onOpenChange ? { onOpenChange } : {})}
        disabled={Boolean(disabled || loading)}
      >
        <SelectPrimitive.Trigger
          ref={ref}
          id={selectId}
          aria-invalid={Boolean(error) || undefined}
          aria-required={required || undefined}
          aria-describedby={describedBy.length > 0 ? describedBy.join(' ') : undefined}
          className={cn(triggerVariants({ size, tone: computedTone }), triggerClassName)}
        >
          {startIcon ? <span aria-hidden="true">{startIcon}</span> : null}
          <SelectPrimitive.Value placeholder={placeholder} />
          <span className="ml-auto flex items-center gap-1">
            {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : null}
            {showClear ? (
              <button
                type="button"
                onClick={handleClear}
                aria-label="Clear selection"
                className="rounded-full p-0.5 transition-colors hover:bg-paper-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            ) : null}
            <SelectPrimitive.Icon>
              <ChevronDown className="h-4 w-4 opacity-70" aria-hidden="true" />
            </SelectPrimitive.Icon>
          </span>
        </SelectPrimitive.Trigger>
        <SelectPrimitive.Portal>
          <SelectPrimitive.Content
            position="popper"
            sideOffset={6}
            className={cn(
              'relative z-50 max-h-96 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-sm border border-stone-200 bg-paper-50 text-ink-900 shadow-lg',
              'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95',
              contentClassName,
            )}
          >
            <SelectPrimitive.ScrollUpButton className="flex h-6 items-center justify-center text-ink-500">
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </SelectPrimitive.ScrollUpButton>
            {searchable ? (
              <div className="border-b border-stone-200 p-2">
                <div className="relative">
                  <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-400" aria-hidden="true" />
                  <input
                    type="text"
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder={searchPlaceholder ?? 'Search…'}
                    aria-label="Filter options"
                    className="h-8 w-full rounded-sm border border-stone-200 bg-paper-50 pl-7 pr-2 text-xs focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                    onKeyDown={e => e.stopPropagation()}
                  />
                </div>
              </div>
            ) : null}
            <SelectPrimitive.Viewport className="p-1">
              {(() => {
                const baseChildren = children
                  ? children
                  : groups
                    ? groups.map(group => (
                        <SelectPrimitive.Group key={group.label}>
                          <SelectPrimitive.Label className="px-2 py-1.5 text-2xs font-semibold uppercase tracking-wider text-ink-500">
                            {group.label}
                          </SelectPrimitive.Label>
                          {renderOptions(group.options)}
                        </SelectPrimitive.Group>
                      ))
                    : options
                      ? renderOptions(options)
                      : null
                const filtered = searchable ? filterChildren(baseChildren, search) : baseChildren
                if (!baseChildren || React.Children.count(filtered) === 0) {
                  return (
                    <div className="px-2 py-6 text-center text-xs text-ink-500">
                      {emptyMessage ?? 'No results found.'}
                    </div>
                  )
                }
                if (
                  searchable &&
                  search.trim() &&
                  React.Children.count(filtered) === 0
                ) {
                  return (
                    <div className="px-2 py-6 text-center text-xs text-ink-500">
                      {emptyMessage ?? 'No results found.'}
                    </div>
                  )
                }
                return filtered
              })()}
            </SelectPrimitive.Viewport>
            <SelectPrimitive.ScrollDownButton className="flex h-6 items-center justify-center text-ink-500">
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </SelectPrimitive.ScrollDownButton>
          </SelectPrimitive.Content>
        </SelectPrimitive.Portal>
      </SelectPrimitive.Root>
      {hint && !error ? (
        <p id={`${selectId}-hint`} className="mt-1 text-xs text-ink-500">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={`${selectId}-error`} className="form-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}

export const SelectItem = SelectPrimitive.Item
export const SelectGroup_ = SelectPrimitive.Group
export const SelectLabel = SelectPrimitive.Label
