'use client'

import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Country, Region } from './checkout-types'

export interface RegionSelectorProps {
  countryCode: string
  region: string
  countries: Country[]
  onCountryChange: (countryCode: string, countryName: string) => void
  onRegionChange: (regionCode: string, regionName: string) => void
  required?: boolean
  className?: string
  idPrefix?: string
  disabled?: boolean
  countryLabel?: string
  regionLabel?: string
}

export function RegionSelector({
  countryCode,
  region,
  countries,
  onCountryChange,
  onRegionChange,
  required = true,
  className,
  idPrefix = 'region',
  disabled,
  countryLabel = 'Country',
  regionLabel = 'State / Region',
}: RegionSelectorProps): React.ReactElement {
  const selectedCountry = countries.find(c => c.code === countryCode)
  const regions: Region[] = selectedCountry?.regions ?? []
  const showRegion = selectedCountry ? selectedCountry.requiresRegion : true

  return (
    <div className={cn('flex flex-col gap-3 sm:flex-row', className)}>
      <div className="flex flex-1 flex-col gap-1">
        <label
          htmlFor={`${idPrefix}-country`}
          className="text-2xs font-semibold uppercase tracking-widest text-ink-500"
        >
          {countryLabel}
          {required ? <span aria-hidden={true} className="text-ember-700">*</span> : null}
        </label>
        <div className="relative">
          <select
            id={`${idPrefix}-country`}
            value={countryCode}
            onChange={e => {
              const code = e.target.value
              const country = countries.find(c => c.code === code)
              onCountryChange(code, country?.name ?? '')
            }}
            disabled={disabled}
            className="h-11 w-full appearance-none rounded-sm border border-stone-300 bg-paper-50 px-3 pr-9 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
            autoComplete="country"
            required={required}
          >
            <option value="">Select country</option>
            {countries.map(c => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
          <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden={true} />
        </div>
      </div>
      {showRegion ? (
        <div className="flex flex-1 flex-col gap-1">
          <label
            htmlFor={`${idPrefix}-state`}
            className="text-2xs font-semibold uppercase tracking-widest text-ink-500"
          >
            {regionLabel}
            {required ? <span aria-hidden={true} className="text-ember-700">*</span> : null}
          </label>
          <div className="relative">
            <select
              id={`${idPrefix}-state`}
              value={region}
              onChange={e => {
                const code = e.target.value
                const found = regions.find(r => r.code === code)
                onRegionChange(code, found?.name ?? '')
              }}
              disabled={disabled || !countryCode}
              className="h-11 w-full appearance-none rounded-sm border border-stone-300 bg-paper-50 px-3 pr-9 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900 disabled:cursor-not-allowed disabled:opacity-50"
              autoComplete="address-level1"
              required={required}
            >
              <option value="">Select {regionLabel.toLowerCase()}</option>
              {regions.map(r => (
                <option key={r.code} value={r.code}>
                  {r.name}
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-500" aria-hidden={true} />
          </div>
        </div>
      ) : null}
    </div>
  )
}
