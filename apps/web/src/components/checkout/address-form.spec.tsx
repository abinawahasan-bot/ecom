import { beforeEach, describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { AddressForm } from './address-form'
import { sampleCountries } from './checkout-data'
import { useAddressBookStore } from './address-book-store'

describe('AddressForm', () => {
  beforeEach(() => {
    useAddressBookStore.getState().clear()
  })

  it('renders all required fields with labels', () => {
    render(<AddressForm countries={sampleCountries} onSubmit={() => {}} />)
    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/street address/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/city/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/country/i)).toBeInTheDocument()
  })

  it('does not submit when required fields are empty', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<AddressForm countries={sampleCountries} onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: /save address/i }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('submits a valid address', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<AddressForm countries={sampleCountries} onSubmit={onSubmit} />)
    await user.type(screen.getByLabelText(/first name/i), 'Avery')
    await user.type(screen.getByLabelText(/last name/i), 'Morgan')
    await user.type(screen.getByLabelText(/street address/i), '482 Mercer St')
    await user.type(screen.getByLabelText(/city/i), 'New York')
    await user.selectOptions(screen.getByLabelText(/state/i), 'NY')
    await user.type(screen.getByLabelText(/zip/i), '10012')
    await user.click(screen.getByRole('button', { name: /save address/i }))
    expect(onSubmit).toHaveBeenCalledTimes(1)
    const submitted = onSubmit.mock.calls[0]![0]
    expect(submitted.firstName).toBe('Avery')
    expect(submitted.city).toBe('New York')
    expect(submitted.region).toBe('NY')
  })

  it('renders cancel button when onCancel is provided', () => {
    const onCancel = vi.fn()
    render(<AddressForm countries={sampleCountries} onSubmit={() => {}} onCancel={onCancel} />)
    expect(screen.getByRole('button', { name: /cancel/i })).toBeInTheDocument()
  })

  it('uses custom submit label', () => {
    render(
      <AddressForm
        countries={sampleCountries}
        onSubmit={() => {}}
        submitLabel="Save changes"
      />,
    )
    expect(screen.getByRole('button', { name: /save changes/i })).toBeInTheDocument()
  })
})
