import type { FilterGroup, FilterValues, ActiveFilterChip } from './browse-types'

export function getOptionLabel(group: FilterGroup, value: string): string {
  const opt = group.options?.find(o => o.value === value)
  return opt?.label ?? value
}

export function getActiveChips(groups: FilterGroup[], values: FilterValues): ActiveFilterChip[] {
  const chips: ActiveFilterChip[] = []
  for (const g of groups) {
    const v = values[g.id]
    if (v === undefined || v === null) continue
    if (g.type === 'range' && Array.isArray(v)) {
      const [min, max] = v as [number, number]
      chips.push({ groupId: g.id, optionValue: 'range', label: `${g.label}: ${min}${g.unit ?? ''} – ${max}${g.unit ?? ''}` })
      continue
    }
    if (g.type === 'rating' && typeof v === 'string') {
      chips.push({ groupId: g.id, optionValue: v, label: `${v}★ & up` })
      continue
    }
    if (Array.isArray(v) && v.length === 2 && typeof v[0] === 'number') {
      continue
    }
    const arr: string[] = Array.isArray(v) ? (v as string[]) : [v as string]
    for (const item of arr) {
      chips.push({ groupId: g.id, optionValue: item, label: `${g.label}: ${getOptionLabel(g, item)}` })
    }
  }
  return chips
}
