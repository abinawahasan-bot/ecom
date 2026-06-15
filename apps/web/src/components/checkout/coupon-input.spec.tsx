import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CouponInput } from './coupon-input'

describe('CouponInput', () => {
  it('renders the placeholder text', () => {
    render(<CouponInput onApply={() => {}} />)
    expect(screen.getByPlaceholderText(/enter coupon code/i)).toBeInTheDocument()
  })

  it('calls onApply with uppercase trimmed code on submit', async () => {
    const onApply = vi.fn()
    const user = userEvent.setup()
    render(<CouponInput onApply={onApply} />)
    const input = screen.getByPlaceholderText(/enter coupon code/i)
    await user.type(input, '  meridian10  ')
    await user.click(screen.getByRole('button', { name: /apply/i }))
    expect(onApply).toHaveBeenCalledWith('MERIDIAN10')
  })

  it('does not call onApply for empty input', async () => {
    const onApply = vi.fn()
    const user = userEvent.setup()
    render(<CouponInput onApply={onApply} />)
    await user.click(screen.getByRole('button', { name: /apply/i }))
    expect(onApply).not.toHaveBeenCalled()
  })

  it('disables the apply button when input is empty', () => {
    render(<CouponInput onApply={() => {}} />)
    const button = screen.getByRole('button', { name: /apply/i })
    expect(button).toBeDisabled()
  })

  it('shows error message', () => {
    render(<CouponInput onApply={() => {}} error="Coupon not found" />)
    expect(screen.getByText('Coupon not found')).toBeInTheDocument()
  })

  it('renders applied state with code and clear button', async () => {
    const onClear = vi.fn()
    const user = userEvent.setup()
    render(<CouponInput onApply={() => {}} onClear={onClear} appliedCode="MERIDIAN10" />)
    expect(screen.getByText('MERIDIAN10')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove coupon meridian10/i }))
    expect(onClear).toHaveBeenCalled()
  })
})
