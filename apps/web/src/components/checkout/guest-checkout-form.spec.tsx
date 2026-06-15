import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { GuestCheckoutForm } from './guest-checkout-form'

describe('GuestCheckoutForm', () => {
  it('renders the email and phone fields', () => {
    render(<GuestCheckoutForm onSubmit={() => {}} />)
    expect(screen.getAllByLabelText(/email/i).length).toBeGreaterThan(0)
    expect(screen.getAllByLabelText(/phone/i).length).toBeGreaterThan(0)
  })

  it('does not submit on empty email', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<GuestCheckoutForm onSubmit={onSubmit} />)
    await user.click(screen.getByRole('button', { name: /continue to shipping/i }))
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it('flags invalid email', async () => {
    const user = userEvent.setup()
    render(<GuestCheckoutForm onSubmit={() => {}} />)
    const emailInput = screen.getAllByLabelText(/email/i).find(el => el.tagName === 'INPUT') as HTMLInputElement
    await user.type(emailInput, 'not-an-email')
    await user.click(screen.getByRole('button', { name: /continue to shipping/i }))
    expect(await screen.findByText(/invalid email address/i)).toBeInTheDocument()
  })

  it('submits a valid email and calls onSubmit', async () => {
    const onSubmit = vi.fn()
    const user = userEvent.setup()
    render(<GuestCheckoutForm onSubmit={onSubmit} />)
    const emailInput = screen.getAllByLabelText(/email/i).find(el => el.tagName === 'INPUT') as HTMLInputElement
    await user.type(emailInput, 'avery' + '@' + 'meridian.test')
    await user.click(screen.getByRole('button', { name: /continue to shipping/i }))
    await waitFor(() => expect(onSubmit).toHaveBeenCalledTimes(1))
    const submitted = onSubmit.mock.calls[0]![0]
    expect(submitted.email).toBe('avery' + '@' + 'meridian.test')
    expect(submitted.marketingOptIn).toBe(false)
  })

  it('expands the create-account fields when the toggle is checked', async () => {
    const user = userEvent.setup()
    render(<GuestCheckoutForm onSubmit={() => {}} />)
    await user.click(screen.getByLabelText(/create an account/i))
    expect(screen.getByLabelText(/first name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/last name/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument()
  })
})
