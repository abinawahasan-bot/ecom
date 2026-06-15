'use client'

import { useId, useState, useMemo, type ReactNode } from 'react'
import { ChevronDown, X, Check, Search } from 'lucide-react'
import { Modal } from '@/components/ui/modal'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import type { FilterGroup, FilterValues, FilterValue, ActiveFilterChip } from './browse-types'
import { getActiveChips, getOptionLabel } from './filters-helpers'

export interface FilterGroupSectionProps {
  group: FilterGroup
  value: FilterValue
  onChange: (value: FilterValue) => void
  className?: string
}

export function FilterGroupSection({ group, value, onChange, className }: FilterGroupSectionProps): React.ReactElement {
  const [open, setOpen] = useState(group.defaultOpen ?? true)
  const [search, setSearch] = useState('')
  const reactId = useId()
  const headingId = `fg-${reactId}-label`
  const filteredOptions = useMemo(() => {
    if (!group.showSearch || !search) return group.options ?? []
    const q = search.toLowerCase()
    return (group.options ?? []).filter(o => o.label.toLowerCase().includes(q))
  }, [group.options, group.showSearch, search])

  if (group.type === 'range') {
    const range = (Array.isArray(value) && value.length === 2 ? value : [group.rangeMin ?? 0, group.rangeMax ?? 100]) as [number, number]
    const [min, max] = range
    return (
      <fieldset className={cn('border-b border-stone-200 py-4', className)} aria-labelledby={headingId}>
        <button
          type="button"
          onClick={() => setOpen(o => !o)}
          aria-expanded={open}
          aria-controls={`${reactId}-body`}
          className="flex w-full items-center justify-between text-left text-2xs font-medium uppercase tracking-wider text-ink-700 focus:outline-none focus-visible:underline"
        >
          <span id={headingId}>{group.label}</span>
          <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
        </button>
        {open ? (
          <div id={`${reactId}-body`} className="mt-3 flex flex-col gap-3">
            <div className="flex items-baseline justify-between text-xs text-ink-500">
              <span>{min} {group.unit}</span>
              <span>{max} {group.unit}</span>
            </div>
            <div className="flex flex-col gap-2">
              <label className="text-2xs uppercase tracking-wider text-ink-500">Min</label>
              <input
                type="range"
                min={group.rangeMin ?? 0}
                max={group.rangeMax ?? 100}
                step={group.rangeStep ?? 1}
                value={min}
                onChange={e => onChange([Number(e.target.value), max])}
                aria-label={`Minimum ${group.label}`}
                className="w-full accent-ink-900"
              />
              <label className="text-2xs uppercase tracking-wider text-ink-500">Max</label>
              <input
                type="range"
                min={group.rangeMin ?? 0}
                max={group.rangeMax ?? 100}
                step={group.rangeStep ?? 1}
                value={max}
                onChange={e => onChange([min, Number(e.target.value)])}
                aria-label={`Maximum ${group.label}`}
                className="w-full accent-ink-900"
              />
            </div>
            {group.helpText ? <p className="text-xs text-ink-500">{group.helpText}</p> : null}
          </div>
        ) : null}
      </fieldset>
    )
  }

  const selectedValues = (
    Array.isArray(value)
      ? value
      : value !== undefined && value !== null
        ? [value as string]
        : []
  ) as string[]
  const isMulti = group.type === 'checkbox' || group.type === 'size' || group.type === 'color' || group.type === 'swatch'
  const handleToggle = (optionValue: string) => {
    if (group.type === 'radio' || group.type === 'rating') {
      onChange(optionValue)
      return
    }
    if (!isMulti) {
      onChange(optionValue)
      return
    }
    const next = selectedValues.includes(optionValue)
      ? selectedValues.filter(v => v !== optionValue)
      : [...selectedValues, optionValue]
    onChange(next.length > 0 ? next : null)
  }

  return (
    <fieldset className={cn('border-b border-stone-200 py-4', className)} aria-labelledby={headingId}>
      <button
        type="button"
        onClick={() => setOpen(o => !o)}
        aria-expanded={open}
        aria-controls={`${reactId}-body`}
        className="flex w-full items-center justify-between text-left text-2xs font-medium uppercase tracking-wider text-ink-700 focus:outline-none focus-visible:underline"
      >
        <span id={headingId}>
          {group.label}
          {group.showCount && selectedValues.length > 0 ? (
            <span className="ml-1.5 text-ink-500">({selectedValues.length})</span>
          ) : null}
        </span>
        <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open ? 'rotate-180' : '')} aria-hidden="true" />
      </button>
      {open ? (
        <div id={`${reactId}-body`} className="mt-3 flex flex-col gap-2">
          {group.showSearch ? (
            <div className="relative">
              <Input
                type="search"
                value={search}
                onChange={e => setSearch(e.target.value)}
                placeholder={group.searchPlaceholder ?? 'Search…'}
                className="h-9 text-xs"
                leadingIcon={<Search className="h-3.5 w-3.5" />}
                aria-label={`Search ${group.label}`}
              />
            </div>
          ) : null}
          {group.type === 'color' || group.type === 'swatch' ? (
            <ul role="list" className="flex flex-wrap gap-2">
              {filteredOptions.map(opt => {
                const checked = selectedValues.includes(opt.value)
                const inputId = `fg-${group.id}-${opt.value}`
                return (
                  <li key={opt.value}>
                    <label
                      htmlFor={inputId}
                      className={cn(
                        'block h-7 w-7 cursor-pointer rounded-full border transition-transform focus-within:ring-2 focus-within:ring-ink-900 focus-within:ring-offset-2',
                        checked ? 'scale-110 ring-2 ring-ink-900 ring-offset-2 ring-offset-paper-50' : 'border-stone-300 hover:scale-110',
                        opt.disabled ? 'cursor-not-allowed opacity-40' : '',
                      )}
                      style={{ backgroundColor: opt.swatch ?? opt.value }}
                      title={opt.label}
                    >
                      <input
                        id={inputId}
                        type={isMulti ? 'checkbox' : 'radio'}
                        name={`fg-${group.id}`}
                        value={opt.value}
                        checked={checked}
                        onChange={() => handleToggle(opt.value)}
                        disabled={opt.disabled}
                        className="sr-only"
                        aria-label={opt.label}
                      />
                      {checked ? (
                        <span aria-hidden="true" className="flex h-full w-full items-center justify-center">
                          <Check className={cn('h-3.5 w-3.5', (opt.swatch ?? '').toLowerCase() === '#ffffff' || (opt.swatch ?? '').toLowerCase() === '#fff' ? 'text-ink-900' : 'text-paper-50')} />
                        </span>
                      ) : null}
                    </label>
                  </li>
                )
              })}
            </ul>
          ) : group.type === 'size' ? (
            <ul role="list" className="flex flex-wrap gap-2">
              {filteredOptions.map(opt => {
                const checked = selectedValues.includes(opt.value)
                return (
                  <li key={opt.value}>
                    <button
                      type="button"
                      onClick={() => !opt.disabled && handleToggle(opt.value)}
                      aria-pressed={checked}
                      disabled={opt.disabled}
                      className={cn(
                        'inline-flex h-9 min-w-[2.5rem] items-center justify-center rounded-sm border px-2 text-xs font-medium uppercase tracking-wider transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900',
                        checked
                          ? 'border-ink-900 bg-ink-900 text-paper-100'
                          : 'border-stone-300 bg-paper-50 text-ink-900 hover:border-ink-900',
                        opt.disabled ? 'cursor-not-allowed opacity-40 line-through' : '',
                      )}
                    >
                      {opt.label}
                    </button>
                  </li>
                )
              })}
            </ul>
          ) : (
            <ul role="list" className="flex flex-col gap-1.5">
              {filteredOptions.map(opt => {
                const checked = selectedValues.includes(opt.value)
                const inputId = `fg-${group.id}-${opt.value}`
                return (
                  <li key={opt.value} className="flex items-center gap-2">
                    <input
                      id={inputId}
                      type={isMulti ? 'checkbox' : 'radio'}
                      name={`fg-${group.id}`}
                      value={opt.value}
                      checked={checked}
                      onChange={() => handleToggle(opt.value)}
                      disabled={opt.disabled}
                      className="h-4 w-4 rounded-sm border-stone-300 text-ink-900 focus:ring-ink-900"
                    />
                    <label htmlFor={inputId} className={cn('flex flex-1 cursor-pointer items-center justify-between text-sm text-ink-900', opt.disabled ? 'cursor-not-allowed opacity-60' : '')}>
                      <span>{opt.label}</span>
                      {group.showCount && opt.count !== undefined ? (
                        <span className="text-2xs text-ink-500">({opt.count})</span>
                      ) : null}
                    </label>
                  </li>
                )
              })}
              {filteredOptions.length === 0 ? (
                <li className="text-xs text-ink-500">No matches</li>
              ) : null}
            </ul>
          )}
        </div>
      ) : null}
    </fieldset>
  )
}

export interface FilterPanelProps {
  groups: FilterGroup[]
  values?: FilterValues
  defaultValues?: FilterValues
  onChange?: (groupId: string, value: FilterValue) => void
  onClearAll?: () => void
  className?: string
  showActiveCount?: boolean
}

export function FilterPanel({
  groups,
  values,
  defaultValues,
  onChange,
  onClearAll,
  className,
  showActiveCount = true,
}: FilterPanelProps): React.ReactElement {
  const isControlled = values !== undefined
  const [internal, setInternal] = useState<FilterValues>(defaultValues ?? {})
  const current = isControlled ? values : internal

  const handleChange = (groupId: string, value: FilterValue) => {
    if (!isControlled) {
      setInternal(prev => {
        const next = { ...prev }
        if (value === null || value === undefined) {
          delete next[groupId]
        } else {
          next[groupId] = value
        }
        return next
      })
    }
    onChange?.(groupId, value)
  }

  const chips = getActiveChips(groups, current)
  const activeCount = chips.length

  return (
    <aside
      aria-label="Filters"
      className={cn('flex flex-col gap-4', className)}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-2xs font-semibold uppercase tracking-widest text-ink-900">
          Filters
          {showActiveCount && activeCount > 0 ? (
            <span className="ml-1.5 text-ink-500">({activeCount})</span>
          ) : null}
        </h2>
        {activeCount > 0 ? (
          <button
            type="button"
            onClick={() => {
              if (!isControlled) setInternal({})
              onClearAll?.()
            }}
            className="text-2xs font-medium uppercase tracking-wider text-ink-700 underline-offset-2 hover:text-ink-900 hover:underline focus:outline-none focus-visible:underline"
          >
            Clear all
          </button>
        ) : null}
      </div>
      <ul role="list" className="flex flex-col">
        {groups.map(g => (
          <li key={g.id}>
            <FilterGroupSection
              group={g}
              value={current[g.id] ?? null}
              onChange={v => handleChange(g.id, v)}
            />
          </li>
        ))}
      </ul>
    </aside>
  )
}

export interface FilterChipsProps {
  chips: ActiveFilterChip[]
  onRemove: (chip: ActiveFilterChip) => void
  onClearAll?: () => void
  className?: string
  emptyLabel?: string
}

export function FilterChips({ chips, onRemove, onClearAll, className, emptyLabel }: FilterChipsProps): React.ReactElement {
  if (chips.length === 0) {
    return emptyLabel ? (
      <p className={cn('text-xs text-ink-500', className)}>{emptyLabel}</p>
    ) : (
      <></> as unknown as React.ReactElement
    )
  }
  return (
    <ul role="list" className={cn('flex flex-wrap items-center gap-2', className)}>
      {chips.map(c => (
        <li key={`${c.groupId}-${c.optionValue}`}>
          <button
            type="button"
            onClick={() => onRemove(c)}
            className="inline-flex items-center gap-1 rounded-sm border border-stone-300 bg-paper-50 px-2 py-1 text-xs text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
          >
            <span>{c.label}</span>
            <X className="h-3 w-3" aria-hidden="true" />
            <span className="sr-only">Remove {c.label}</span>
          </button>
        </li>
      ))}
      {onClearAll ? (
        <li>
          <button
            type="button"
            onClick={onClearAll}
            className="text-xs font-medium uppercase tracking-wider text-ink-700 underline-offset-2 hover:text-ink-900 hover:underline focus:outline-none focus-visible:underline"
          >
            Clear all
          </button>
        </li>
      ) : null}
    </ul>
  )
}

export interface FilterMobileProps {
  groups: FilterGroup[]
  values?: FilterValues
  defaultValues?: FilterValues
  onChange?: (groupId: string, value: FilterValue) => void
  onApply?: (values: FilterValues) => void
  onClearAll?: () => void
  trigger?: ReactNode
  resultCount?: number
  className?: string
  title?: string
}

export function FilterMobile({
  groups,
  values,
  defaultValues,
  onChange,
  onApply,
  onClearAll,
  trigger,
  resultCount,
  className,
  title = 'Filters',
}: FilterMobileProps): React.ReactElement {
  const isControlled = values !== undefined
  const [internal, setInternal] = useState<FilterValues>(defaultValues ?? {})
  const [open, setOpen] = useState(false)
  const current = isControlled ? values : internal
  const handleChange = (groupId: string, value: FilterValue) => {
    if (!isControlled) {
      setInternal(prev => {
        const next = { ...prev }
        if (value === null || value === undefined) {
          delete next[groupId]
        } else {
          next[groupId] = value
        }
        return next
      })
    }
    onChange?.(groupId, value)
  }
  const chips = getActiveChips(groups, current)
  const activeCount = chips.length
  const handleApply = () => {
    onApply?.(current)
    setOpen(false)
  }
  return (
    <div className={className}>
      {trigger ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-sm border border-stone-300 bg-paper-50 px-3 py-2 text-sm text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
        >
          {trigger}
          {activeCount > 0 ? (
            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-ink-900 px-1.5 text-2xs font-semibold text-paper-100">
              {activeCount}
            </span>
          ) : null}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="inline-flex items-center gap-2 rounded-sm border border-stone-300 bg-paper-50 px-3 py-2 text-sm text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
        >
          Filters
          {activeCount > 0 ? (
            <span className="inline-flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-ink-900 px-1.5 text-2xs font-semibold text-paper-100">
              {activeCount}
            </span>
          ) : null}
        </button>
      )}
      <Modal
        open={open}
        onOpenChange={setOpen}
        title={title}
        description={resultCount !== undefined ? `${resultCount} results` : undefined}
        size="lg"
        footer={
          <>
            <button
              type="button"
              onClick={() => {
                if (!isControlled) setInternal({})
                onClearAll?.()
              }}
              className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-4 text-sm font-medium text-ink-900 transition-colors hover:border-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              Clear
            </button>
            <button
              type="button"
              onClick={handleApply}
              className="inline-flex h-11 items-center justify-center rounded-sm bg-ink-900 px-4 text-sm font-medium text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900"
            >
              Apply ({activeCount})
            </button>
          </>
        }
      >
        <div className="max-h-[60vh] overflow-y-auto">
          <FilterPanel
            groups={groups}
            values={current}
            onChange={handleChange}
            showActiveCount={false}
          />
        </div>
      </Modal>
    </div>
  )
}
