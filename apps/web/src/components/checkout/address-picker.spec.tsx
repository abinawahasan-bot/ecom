import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddressPicker } from './address-picker'
import { useAddressBookStore } from './address-book-store'
import { sampleAddresses, sampleCountries } from './checkout-data'
import type { Address } from './checkout-types'

describe('AddressPicker', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
  })

  it('renders the title and an "add new" link when addresses exist', () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    render(
      <AddressPicker
        countries={sampleCountries}
        value={null}
        onChange={() => {}}
      />,
    )
    expect(screen.getByText(/shipping address/i)).toBeInTheDocument()
    expect(screen.getByText(/use a different address/i)).toBeInTheDocument()
  })

  it('falls back to the form when there are no saved addresses', () => {
    render(
      <AddressPicker
        countries={sampleCountries}
        value={null}
        onChange={() => {}}
      />,
    )
    expect(screen.getByRole('button', { name: /save address/i })).toBeInTheDocument()
  })

  it('selects an address from the list', async () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <AddressPicker
        countries={sampleCountries}
        value={null}
        onChange={onChange}
      />,
    )
    const buttons = screen.getAllByRole('button')
    const home = buttons.find(b => b.textContent?.includes('Home'))
    expect(home).toBeDefined()
    if (home) await user.click(home)
    expect(onChange).toHaveBeenCalled()
  })

  it('switches to the new-address form when "use a different address" is clicked', async () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    const onChange = vi.fn()
    const user = userEvent.setup()
    render(
      <AddressPicker
        countries={sampleCountries}
        value={null}
        onChange={onChange}
      />,
    )
    await user.click(screen.getByText(/use a different address/i))
    expect(screen.getByRole('button', { name: /save address/i })).toBeInTheDocument()
  })

  it('marks the selected address with aria-pressed', () => {
    sampleAddresses.forEach(a => useAddressBookStore.getState().add(a))
    const value: Address | null = useAddressBookStore.getState().getById('addr-1')!
    render(
      <AddressPicker
        countries={sampleCountries}
        value={value}
        onChange={() => {}}
      />,
    )
    const buttons = screen.getAllByRole('button')
    const home = buttons.find(b => b.textContent?.includes('Home'))
    expect(home?.getAttribute('aria-pressed')).toBe('true')
  })
})
