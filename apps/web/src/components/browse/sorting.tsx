'use client'

import { useId, useState, useRef, useEffect, type KeyboardEvent } from 'react'
import { ChevronDown, ArrowUp, ArrowDown, Check } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { SortOption, SortValue, SortDirection, SortVariant } from './browse-types'

export interface SortMenuProps {
  options: SortOption[]
  value?: SortValue
  defaultValue?: SortValue
  direction?: SortDirection
  defaultDirection?: SortDirection
  onChange?: (value: SortValue, direction: SortDirection) => void
  variant?: SortVariant
  size?: 'sm' | 'md'
  label?: string
  showDirection?: boolean
  className?: string
}

export function SortMenu({
  options,
  value,
  defaultValue,
  direction,
  defaultDirection,
  onChange,
  variant = 'dropdown',
  size = 'md',
  label = 'Sort by',
  showDirection = true,
  className,
}: SortMenuProps): React.ReactElement {
  const reactId = useId()
  const isControlled = value !== undefined
  const [internalValue, setInternalValue] = useState<SortValue>(defaultValue ?? options[0]?.value ?? 'relevance')
  const [internalDir, setInternalDir] = useState<SortDirection>(defaultDirection ?? options.find(o => o.value === (defaultValue ?? options[0]?.value))?.defaultDirection ?? 'desc')
  const currentValue = isControlled ? value : internalValue
  const currentDir = direction ?? internalDir
  const currentOption = options.find(o => o.value === currentValue) ?? options[0]

  const handleSelect = (next: SortValue) => {
    const nextOption = options.find(o => o.value === next)
    const nextDir = nextOption?.defaultDirection ?? currentDir
    if (!isControlled) {
      setInternalValue(next)
      if (direction === undefined) setInternalDir(nextDir)
    }
    onChange?.(next, nextDir)
  }

  const handleDirectionToggle = () => {
    const nextDir = currentDir === 'asc' ? 'desc' : 'asc'
    if (direction === undefined) setInternalDir(nextDir)
    if (currentOption) onChange?.(currentOption.value, nextDir)
  }

  if (variant === 'tabs' || variant === 'segmented') {
    const isSegmented = variant === 'segmented'
    return (
      <div
        role={isSegmented ? 'group' : 'tablist'}
        aria-label={label}
        className={cn(
          isSegmented
            ? 'inline-flex flex-wrap gap-1 rounded-sm border border-stone-300 bg-paper-50 p-1'
            : 'flex flex-wrap gap-x-4 gap-y-2 border-b border-stone-200',
          className,
        )}
      >
        {options.map(opt => {
          const isActive = opt.value === currentValue
          return (
            <button
              key={opt.id}
              type="button"
              role={isSegmented ? 'radio' : 'tab'}
              aria-checked={isSegmented ? isActive : undefined}
              aria-selected={!isSegmented ? isActive : undefined}
              tabIndex={!isSegmented ? (isActive ? 0 : -1) : 0}
              onClick={() => handleSelect(opt.value)}
              className={cn(
                'inline-flex items-center gap-1.5 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                size === 'sm' ? 'px-2 py-1 text-xs' : 'px-3 py-2 text-sm',
                isSegmented
                  ? isActive
                    ? 'rounded-sm bg-ink-900 px-2.5 py-1 text-paper-100'
                    : 'rounded-sm text-ink-700 hover:bg-paper-200'
                  : isActive
                    ? 'border-b-2 border-ink-900 text-ink-900'
                    : 'border-b-2 border-transparent text-ink-500 hover:text-ink-900',
              )}
            >
              {opt.label}
            </button>
          )
        })}
      </div>
    )
  }

  if (variant === 'select') {
    return (
      <label className={cn('inline-flex items-center gap-2 text-sm', className)}>
        <span className="text-2xs uppercase tracking-wider text-ink-500">{label}</span>
        <select
          value={currentValue}
          onChange={e => handleSelect(e.target.value as SortValue)}
          className="appearance-none rounded-sm border border-stone-300 bg-paper-50 py-2 pl-3 pr-8 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
          aria-label={label}
        >
          {options.map(o => (
            <option key={o.id} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>
      </label>
    )
  }

  return <SortDropdown
    options={options}
    currentValue={currentValue}
    currentDir={currentDir}
    {...(currentOption ? { currentOption } : {})}
    onSelect={handleSelect}
    onDirectionToggle={handleDirectionToggle}
    showDirection={showDirection}
    label={label}
    size={size}
    menuId={`sort-${reactId}`}
    {...(className ? { className } : {})}
  />
}

interface SortDropdownProps {
  options: SortOption[]
  currentValue: SortValue
  currentDir: SortDirection
  currentOption?: SortOption
  onSelect: (next: SortValue) => void
  onDirectionToggle: () => void
  showDirection: boolean
  label: string
  size: 'sm' | 'md'
  menuId: string
  className?: string
}

function SortDropdown({
  options,
  currentValue,
  currentDir,
  currentOption,
  onSelect,
  onDirectionToggle,
  showDirection,
  label,
  size,
  menuId,
  className,
}: SortDropdownProps): React.ReactElement {
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const triggerRef = useRef<HTMLButtonElement>(null)
  const itemRefs = useRef<Array<HTMLButtonElement | null>>([])

  useEffect(() => {
    if (!open) return
    function onClick(e: MouseEvent) {
      if (triggerRef.current?.contains(e.target as Node)) return
      const target = e.target as Node
      for (const ref of itemRefs.current) {
        if (ref?.contains(target)) return
      }
      setOpen(false)
    }
    function onKey(e: globalThis.KeyboardEvent) {
      if (e.key === 'Escape') {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    document.addEventListener('mousedown', onClick)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  useEffect(() => {
    if (open) {
      const idx = options.findIndex(o => o.value === currentValue)
      setActiveIndex(idx >= 0 ? idx : 0)
      requestAnimationFrame(() => {
        itemRefs.current[activeIndex >= 0 ? activeIndex : 0]?.focus()
      })
    }
  }, [open, options, currentValue, activeIndex])

  const handleKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setOpen(true)
    } else if (e.key === 'Enter' || e.key === ' ') {
      if (!open) {
        e.preventDefault()
        setOpen(true)
      }
    }
  }

  const handleItemKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      const next = (index + 1) % options.length
      setActiveIndex(next)
      itemRefs.current[next]?.focus()
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      const prev = (index - 1 + options.length) % options.length
      setActiveIndex(prev)
      itemRefs.current[prev]?.focus()
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActiveIndex(0)
      itemRefs.current[0]?.focus()
    } else if (e.key === 'End') {
      e.preventDefault()
      const last = options.length - 1
      setActiveIndex(last)
      itemRefs.current[last]?.focus()
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      const opt = options[index]
      if (opt) onSelect(opt.value)
      setOpen(false)
      triggerRef.current?.focus()
    }
  }

  return (
    <div className={cn('relative inline-block', className)}>
      <div className="inline-flex items-center gap-1">
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={menuId}
          onClick={() => setOpen(o => !o)}
          onKeyDown={handleKeyDown}
          className={cn(
            'inline-flex items-center gap-2 rounded-sm border border-stone-300 bg-paper-50 text-sm text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
            size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-11 px-3 text-sm',
          )}
        >
          <span className="text-2xs uppercase tracking-wider text-ink-500">{label}:</span>
          <span className="font-medium">{currentOption?.label ?? ''}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 text-ink-500 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
        </button>
        {showDirection ? (
          <button
            type="button"
            onClick={onDirectionToggle}
            aria-label={currentDir === 'asc' ? 'Sort ascending' : 'Sort descending'}
            aria-pressed={currentDir === 'asc'}
            className={cn(
              'inline-flex items-center justify-center rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
              size === 'sm' ? 'h-9 w-9' : 'h-11 w-11',
            )}
          >
            {currentDir === 'asc' ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
          </button>
        ) : null}
      </div>
      {open ? (
        <div
          id={menuId}
          role="menu"
          aria-label={label}
          className="absolute right-0 top-full z-40 mt-1 flex w-72 max-w-[90vw] flex-col rounded-sm border border-stone-200 bg-paper-50 shadow-xl"
        >
          <ul role="none" className="flex flex-col py-1">
            {options.map((opt, i) => {
              const isActive = opt.value === currentValue
              return (
                <li key={opt.id} role="none">
                  <button
                    type="button"
                    role="menuitemradio"
                    aria-checked={isActive}
                    tabIndex={open ? 0 : -1}
                    ref={el => {
                      itemRefs.current[i] = el
                    }}
                    onClick={() => {
                      onSelect(opt.value)
                      setOpen(false)
                      triggerRef.current?.focus()
                    }}
                    onKeyDown={e => handleItemKeyDown(e, i)}
                    className={cn(
                      'flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm text-ink-900 transition-colors focus:outline-none focus-visible:bg-paper-200',
                      isActive ? 'bg-paper-200' : 'hover:bg-paper-200',
                    )}
                  >
                    <span className="flex flex-col">
                      <span className="font-medium">{opt.label}</span>
                      {opt.description ? <span className="text-2xs text-ink-500">{opt.description}</span> : null}
                    </span>
                    {isActive ? <Check className="h-4 w-4 text-ink-900" aria-hidden="true" /> : null}
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ) : null}
    </div>
  )
}

export interface SortTabsProps {
  options: SortOption[]
  value?: SortValue
  defaultValue?: SortValue
  onChange?: (value: SortValue) => void
  className?: string
  size?: 'sm' | 'md'
}

export function SortTabs({ options, value, defaultValue, onChange, className, size = 'md' }: SortTabsProps): React.ReactElement {
  return (
    <SortMenu
      options={options}
      {...(value !== undefined ? { value } : {})}
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(onChange ? { onChange: v => onChange(v) } : {})}
      variant="tabs"
      size={size}
      label="Sort"
      showDirection={false}
      {...(className ? { className } : {})}
    />
  )
}

export interface SortSegmentedProps {
  options: SortOption[]
  value?: SortValue
  defaultValue?: SortValue
  onChange?: (value: SortValue) => void
  className?: string
  size?: 'sm' | 'md'
}

export function SortSegmented({ options, value, defaultValue, onChange, className, size = 'md' }: SortSegmentedProps): React.ReactElement {
  return (
    <SortMenu
      options={options}
      {...(value !== undefined ? { value } : {})}
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(onChange ? { onChange: v => onChange(v) } : {})}
      variant="segmented"
      size={size}
      label="Sort"
      showDirection={false}
      {...(className ? { className } : {})}
    />
  )
}

export interface SortSelectProps {
  options: SortOption[]
  value?: SortValue
  defaultValue?: SortValue
  onChange?: (value: SortValue) => void
  className?: string
  label?: string
}

export function SortSelect({ options, value, defaultValue, onChange, className, label = 'Sort by' }: SortSelectProps): React.ReactElement {
  return (
    <SortMenu
      options={options}
      {...(value !== undefined ? { value } : {})}
      {...(defaultValue !== undefined ? { defaultValue } : {})}
      {...(onChange ? { onChange: v => onChange(v) } : {})}
      variant="select"
      label={label}
      showDirection={false}
      {...(className ? { className } : {})}
    />
  )
}

export interface SortDirectionToggleProps {
  direction?: SortDirection
  defaultDirection?: SortDirection
  onChange?: (direction: SortDirection) => void
  className?: string
  size?: 'sm' | 'md'
  label?: string
}

export function SortDirectionToggle({
  direction,
  defaultDirection = 'desc',
  onChange,
  className,
  size = 'md',
  label = 'Sort direction',
}: SortDirectionToggleProps): React.ReactElement {
  const isControlled = direction !== undefined
  const [internal, setInternal] = useState<SortDirection>(defaultDirection)
  const current = isControlled ? direction : internal
  const toggle = () => {
    const next = current === 'asc' ? 'desc' : 'asc'
    if (!isControlled) setInternal(next)
    onChange?.(next)
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      aria-pressed={current === 'asc'}
      className={cn(
        'inline-flex items-center justify-center gap-1.5 rounded-sm border border-stone-300 bg-paper-50 text-ink-700 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
        size === 'sm' ? 'h-9 px-2.5 text-xs' : 'h-11 px-3 text-sm',
        className,
      )}
    >
      {current === 'asc' ? <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" /> : <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />}
      <span>{current === 'asc' ? 'Ascending' : 'Descending'}</span>
    </button>
  )
}
