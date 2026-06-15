'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'
import { useAddressBookStore } from './address-book-store'
import { AddressForm } from './address-form'
import type { Address, Country } from './checkout-types'

export interface AddressPickerProps {
  countries: Country[]
  value?: Address | null
  onChange: (address: Address) => void
  title?: string
  addNewLabel?: string
  showSavedAddresses?: boolean
  className?: string
  type?: 'shipping' | 'billing' | 'both'
  formId?: string
}

export function AddressPicker({
  countries,
  value,
  onChange,
  title = 'Shipping address',
  addNewLabel = 'Use a different address',
  showSavedAddresses = true,
  className,
  type = 'shipping',
  formId = 'address-picker',
}: AddressPickerProps): React.ReactElement {
  const addresses = useAddressBookStore(s => s.addresses)
  const add = useAddressBookStore(s => s.add)
  const [editing, setEditing] = useState(false)

  const filtered = addresses.filter(
    a => !a.type || a.type === type || a.type === 'both',
  )

  if (editing || (filtered.length === 0 && !value)) {
    return (
      <div className={cn('flex flex-col gap-4', className)}>
        <AddressForm
          countries={countries}
          formId={`${formId}-form`}
          onSubmit={address => {
            add(address)
            onChange(address)
            setEditing(false)
          }}
          {...(filtered.length > 0
            ? { onCancel: () => setEditing(false) }
            : {})}
          title={title}
          type={type}
        />
      </div>
    )
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-serif text-lg text-ink-900">{title}</h3>
        {showSavedAddresses && filtered.length > 0 ? (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
          >
            {addNewLabel}
          </button>
        ) : null}
      </div>
      {filtered.length > 0 ? (
        <div className="flex flex-col gap-2">
          {filtered.map(address => {
            const selected = value?.id === address.id
            return (
              <button
                key={address.id}
                type="button"
                onClick={() => onChange(address)}
                aria-pressed={selected}
                className={cn(
                  'flex flex-col gap-1 border p-4 text-left transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2',
                  selected
                    ? 'border-ink-900 bg-paper-100'
                    : 'border-stone-200 bg-paper-50 hover:border-stone-300',
                )}
              >
                <span className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider text-ink-700">
                  {address.label ?? 'Address'}
                  {address.isDefault ? (
                    <span className="rounded-sm bg-sage-100 px-1.5 py-0.5 text-2xs font-semibold uppercase tracking-wider text-sage-700">
                      Default
                    </span>
                  ) : null}
                </span>
                <span className="text-sm text-ink-900">
                  {address.firstName} {address.lastName}
                </span>
                <span className="text-xs text-ink-500">
                  {address.street1}
                  {address.street2 ? `, ${address.street2}` : ''}, {address.city}{' '}
                  {address.region} {address.postalCode}
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
