import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddressList } from './address-list'
import { useAddressBookStore } from './address-book-store'
import { sampleAddresses, sampleCountries } from './checkout-data'

describe('AddressList', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
  })

  it('shows the empty message when no addresses', () => {
    render(<AddressList countries={sampleCountries} emptyMessage="No addresses yet" />)
    expect(screen.getByText('No addresses yet')).toBeInTheDocument()
  })

  it('renders one card per address', () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    render(<AddressList countries={sampleCountries} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(sampleAddresses.length)
  })

  it('opens an add form when clicking the Add new address button', async () => {
    const user = userEvent.setup()
    render(<AddressList countries={sampleCountries} />)
    await user.click(screen.getByRole('button', { name: /add new address/i }))
    expect(screen.getByRole('button', { name: /save address/i })).toBeInTheDocument()
  })

  it('does not render the add button when showAdd is false', () => {
    render(<AddressList countries={sampleCountries} showAdd={false} />)
    expect(screen.queryByRole('button', { name: /add new address/i })).not.toBeInTheDocument()
  })

  it('filters addresses by type when filterType is set', () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    render(<AddressList countries={sampleCountries} filterType="billing" />)
    expect(screen.getAllByRole('listitem')).toHaveLength(1)
  })

  it('calls onRemove from card when remove clicked', async () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(<AddressList countries={sampleCountries} onRemove={onRemove} />)
    await user.click(screen.getByRole('button', { name: /remove home/i }))
    expect(onRemove).toHaveBeenCalled()
  })
})
