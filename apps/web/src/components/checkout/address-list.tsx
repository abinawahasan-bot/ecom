'use client'

import { useState, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAddressBookStore } from './address-book-store'
import { AddressCard } from './address-card'
import { AddressForm } from './address-form'
import type { Address, Country } from './checkout-types'

export interface AddressListProps {
  countries: Country[]
  selectedId?: string
  onSelect?: (address: Address) => void
  selectable?: boolean
  showAdd?: boolean
  emptyMessage?: string
  className?: string
  filterType?: 'shipping' | 'billing' | 'both'
  onEdit?: (address: Address) => void
  onRemove?: (address: Address) => void
  addFormTitle?: string
}

export function AddressList({
  countries,
  selectedId,
  onSelect,
  selectable = false,
  showAdd = true,
  emptyMessage = 'No saved addresses yet.',
  className,
  filterType,
  onEdit: onEditProp,
  onRemove: onRemoveProp,
  addFormTitle = 'Add a new address',
}: AddressListProps): React.ReactElement {
  const addresses = useAddressBookStore(s => s.addresses)
  const add = useAddressBookStore(s => s.add)
  const update = useAddressBookStore(s => s.update)
  const remove = useAddressBookStore(s => s.remove)
  const setDefault = useAddressBookStore(s => s.setDefault)

  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)

  const filtered = filterType
    ? addresses.filter(a => !a.type || a.type === filterType || a.type === 'both')
    : addresses

  const handleAdd = (address: Address): void => {
    add(address)
    setAdding(false)
  }

  const handleEdit = (address: Address): void => {
    update(address.id, address)
    setEditingId(null)
    onEditProp?.(address)
  }

  const handleRemove = (address: Address): void => {
    remove(address.id)
    onRemoveProp?.(address)
  }

  const handleSetDefault = (address: Address): void => {
    setDefault(address.id)
  }

  let body: ReactNode
  if (filtered.length === 0 && !adding) {
    body = <p className="text-sm text-ink-500">{emptyMessage}</p>
  } else {
    body = (
      <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {filtered.map(address => (
          <li key={address.id}>
            {editingId === address.id ? (
              <AddressForm
                countries={countries}
                initialAddress={address}
                onSubmit={handleEdit}
                onCancel={() => setEditingId(null)}
                submitLabel="Save changes"
                title={`Edit ${address.label ?? 'address'}`}
              />
            ) : (
              <AddressCard
                address={address}
                selected={selectedId === address.id}
                selectable={selectable}
                {...(onSelect ? { onSelect } : {})}
                onEdit={a => {
                  if (onEditProp) onEditProp(a)
                  else setEditingId(a.id)
                }}
                onRemove={handleRemove}
                onSetDefault={handleSetDefault}
              />
            )}
          </li>
        ))}
      </ul>
    )
  }

  return (
    <div className={cn('flex flex-col gap-4', className)}>
      {body}
      {showAdd ? (
        adding ? (
          <div className="rounded-sm border border-stone-200 bg-paper-50 p-4">
            <AddressForm
              countries={countries}
              onSubmit={handleAdd}
              onCancel={() => setAdding(false)}
              title={addFormTitle}
              submitLabel="Save address"
            />
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setAdding(true)}
            className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-sm border border-dashed border-stone-300 bg-paper-50 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden={true} />
            Add new address
          </button>
        )
      ) : null}
    </div>
  )
}
