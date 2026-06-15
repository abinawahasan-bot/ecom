'use client'

import { useState, type ChangeEvent, type FormEvent } from 'react'
import { cn } from '@/lib/utils'
import { RegionSelector } from './region-selector'
import {
  emptyAddress,
  validateAddress,
  type AddressValidation,
} from './address-helpers'
import { generateAddressId } from './address-book-store'
import type { Address, Country } from './checkout-types'

export interface AddressFormProps {
  initialAddress?: Partial<Address>
  countries: Country[]
  onSubmit: (address: Address) => void
  onCancel?: () => void
  submitLabel?: string
  title?: string
  showTitle?: boolean
  showLabel?: boolean
  showCompany?: boolean
  showPhone?: boolean
  showDeliveryInstructions?: boolean
  type?: 'shipping' | 'billing' | 'both'
  className?: string
  formId?: string
}

export function AddressForm({
  initialAddress,
  countries,
  onSubmit,
  onCancel,
  submitLabel = 'Save address',
  title,
  showTitle = true,
  showLabel = true,
  showCompany = true,
  showPhone = true,
  showDeliveryInstructions = false,
  type = 'shipping',
  className,
  formId = 'address-form',
}: AddressFormProps): React.ReactElement {
  const [address, setAddress] = useState<Address>(() => {
    const base = emptyAddress()
    const initial = initialAddress ?? {}
    const countryCode = initial.countryCode ?? base.countryCode
    const usCountry = countries.find(c => c.code === countryCode)
    return {
      ...base,
      ...initial,
      id: initial.id ?? '',
      type,
      countryCode,
      country: initial.country ?? usCountry?.name ?? '',
    }
  })
  const [errors, setErrors] = useState<Set<string>>(new Set())

  const set = <K extends keyof Address>(key: K, value: Address[K]): void => {
    setAddress(prev => ({ ...prev, [key]: value }))
  }

  const handleSubmit = (e: FormEvent<HTMLFormElement>): void => {
    e.preventDefault()
    const result: AddressValidation = validateAddress(address, countries.find(c => c.code === address.countryCode))
    if (!result.valid) {
      setErrors(new Set(result.errors))
      return
    }
    const final: Address = {
      ...address,
      id: address.id || generateAddressId(),
    }
    onSubmit(final)
  }

  const hasError = (key: string): boolean => errors.has(key as never)
  const errorId = (key: string): string => `${formId}-${key}-error`

  return (
    <form
      id={formId}
      onSubmit={handleSubmit}
      noValidate
      className={cn('flex flex-col gap-4', className)}
      aria-label={title ?? 'Address form'}
    >
      {showTitle && title ? (
        <h3 className="font-serif text-lg text-ink-900">{title}</h3>
      ) : null}

      {showLabel ? (
        <Field
          id={`${formId}-label`}
          label="Label (optional)"
          value={address.label ?? ''}
          onChange={v => set('label', v || undefined)}
          placeholder="Home, Office, etc."
          maxLength={32}
        />
      ) : null}

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${formId}-first-name`}
          label="First name"
          required
          value={address.firstName}
          onChange={v => set('firstName', v)}
          error={hasError('firstName_required') ? 'Required' : undefined}
          errorId={errorId('firstName_required')}
          autoComplete="given-name"
        />
        <Field
          id={`${formId}-last-name`}
          label="Last name"
          required
          value={address.lastName}
          onChange={v => set('lastName', v)}
          error={hasError('lastName_required') ? 'Required' : undefined}
          errorId={errorId('lastName_required')}
          autoComplete="family-name"
        />
      </div>

      {showCompany ? (
        <Field
          id={`${formId}-company`}
          label="Company (optional)"
          value={address.company ?? ''}
          onChange={v => set('company', v || undefined)}
          autoComplete="organization"
        />
      ) : null}

      <Field
        id={`${formId}-street1`}
        label="Street address"
        required
        value={address.street1}
        onChange={v => set('street1', v)}
        error={hasError('street1_required') ? 'Required' : undefined}
        errorId={errorId('street1_required')}
        autoComplete="address-line1"
      />
      <Field
        id={`${formId}-street2`}
        label="Apt, suite, etc. (optional)"
        value={address.street2 ?? ''}
        onChange={v => set('street2', v || undefined)}
        autoComplete="address-line2"
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id={`${formId}-city`}
          label="City"
          required
          value={address.city}
          onChange={v => set('city', v)}
          error={hasError('city_required') ? 'Required' : undefined}
          errorId={errorId('city_required')}
          autoComplete="address-level2"
        />
        <Field
          id={`${formId}-postal`}
          label={
            countries.find(c => c.code === address.countryCode)?.postalCodeLabel ?? 'Postal code'
          }
          required
          value={address.postalCode}
          onChange={v => set('postalCode', v)}
          error={
            hasError('postalCode_required')
              ? 'Required'
              : hasError('postalCode_invalid')
                ? 'Invalid postal code'
                : undefined
          }
          errorId={errorId('postalCode_invalid')}
          autoComplete="postal-code"
        />
      </div>

      <RegionSelector
        idPrefix={formId}
        countryCode={address.countryCode}
        region={address.region}
        countries={countries}
        onCountryChange={(code, _name) => {
          setAddress(prev => ({
            ...prev,
            countryCode: code,
            country: countries.find(c => c.code === code)?.name ?? '',
            region: '',
          }))
        }}
        onRegionChange={(code, _name) =>
          setAddress(prev => ({ ...prev, region: code }))
        }
      />

      {showPhone ? (
        <Field
          id={`${formId}-phone`}
          label="Phone (optional)"
          type="tel"
          value={address.phone ?? ''}
          onChange={v => set('phone', v || undefined)}
          autoComplete="tel"
          error={hasError('phone_invalid') ? 'Invalid phone number' : undefined}
          errorId={errorId('phone_invalid')}
        />
      ) : null}

      {showDeliveryInstructions ? (
        <div className="flex flex-col gap-1">
          <label
            htmlFor={`${formId}-instructions`}
            className="text-2xs font-semibold uppercase tracking-widest text-ink-500"
          >
            Delivery instructions (optional)
          </label>
          <textarea
            id={`${formId}-instructions`}
            value={address.deliveryInstructions ?? ''}
            onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
              set('deliveryInstructions', e.target.value || undefined)
            }
            rows={2}
            className="rounded-sm border border-stone-300 bg-paper-50 px-3 py-2 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
          />
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-3 pt-2">
        <button
          type="submit"
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          {submitLabel}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-6 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            Cancel
          </button>
        ) : null}
      </div>
    </form>
  )
}

interface FieldProps {
  id: string
  label: string
  value: string
  onChange: (value: string) => void
  type?: 'text' | 'tel' | 'email'
  required?: boolean
  placeholder?: string
  maxLength?: number
  autoComplete?: string
  error?: string | undefined
  errorId?: string | undefined
}

function Field({
  id,
  label,
  value,
  onChange,
  type = 'text',
  required,
  placeholder,
  maxLength,
  autoComplete,
  error,
  errorId,
}: FieldProps): React.ReactElement {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
        {label}
        {required ? <span aria-hidden={true} className="text-ember-700">*</span> : null}
      </label>
      <input
        id={id}
        type={type}
        value={value}
        onChange={e => onChange(e.target.value)}
        required={required}
        placeholder={placeholder}
        maxLength={maxLength}
        autoComplete={autoComplete}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
        className={cn(
          'h-11 rounded-sm border border-stone-300 bg-paper-50 px-3 text-sm text-ink-900 placeholder:text-ink-400 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900',
          error && 'border-ember-600 focus:border-ember-600 focus:ring-ember-600',
        )}
      />
      {error ? (
        <p id={errorId} className="text-2xs text-ember-700" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  )
}
