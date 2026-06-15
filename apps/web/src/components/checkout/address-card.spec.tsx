import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddressCard } from './address-card'
import { useAddressBookStore } from './address-book-store'
import { sampleAddresses } from './checkout-data'

describe('AddressCard', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
  })

  it('renders the formatted address', () => {
    const addr = useAddressBookStore.getState().getById('addr-1')!
    render(<AddressCard address={addr} />)
    expect(screen.getByText(/482 Mercer Street/i)).toBeInTheDocument()
  })

  it('shows the default badge when address is default', () => {
    const addr = useAddressBookStore.getState().getById('addr-1')!
    render(<AddressCard address={addr} defaultBadge="Default" />)
    expect(screen.getByText('Default')).toBeInTheDocument()
  })

  it('renders selectable radio when selectable and fires onSelect', async () => {
    const onSelect = vi.fn()
    const user = userEvent.setup()
    const addr = useAddressBookStore.getState().getById('addr-1')!
    render(<AddressCard address={addr} selectable selected={false} onSelect={onSelect} />)
    await user.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith(addr)
  })

  it('renders edit and remove actions when callbacks provided', async () => {
    const onEdit = vi.fn()
    const onRemove = vi.fn()
    const user = userEvent.setup()
    const addr = useAddressBookStore.getState().getById('addr-2')!
    render(<AddressCard address={addr} onEdit={onEdit} onRemove={onRemove} />)
    await user.click(screen.getByRole('button', { name: /edit office/i }))
    expect(onEdit).toHaveBeenCalledWith(addr)
    await user.click(screen.getByRole('button', { name: /remove office/i }))
    expect(onRemove).toHaveBeenCalledWith(addr)
  })

  it('renders a "set as default" link when not default', () => {
    const addr = useAddressBookStore.getState().getById('addr-2')!
    render(<AddressCard address={addr} onSetDefault={() => {}} />)
    expect(screen.getByText(/set as default/i)).toBeInTheDocument()
  })
})
