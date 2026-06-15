import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CouponBadge } from './coupon-badge'
import type { Coupon } from './checkout-types'

const coupon: Coupon = {
  code: 'MERIDIAN10',
  label: '10% off',
  description: 'Save 10% on any order over $50.',
  type: 'percentage',
  value: 10,
  minOrderAmount: 50,
  appliesToShipping: false,
  active: true,
}

describe('CouponBadge', () => {
  it('renders the code and description', () => {
    render(<CouponBadge coupon={coupon} />)
    expect(screen.getByText('MERIDIAN10')).toBeInTheDocument()
    expect(screen.getByText(/save 10% on any order over \$50/i)).toBeInTheDocument()
  })

  it('hides the description when showDescription is false', () => {
    render(<CouponBadge coupon={coupon} showDescription={false} />)
    expect(screen.queryByText(/save 10%/i)).not.toBeInTheDocument()
  })

  it('renders a remove button when onRemove is provided', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(<CouponBadge coupon={coupon} onRemove={onRemove} />)
    await user.click(screen.getByRole('button', { name: /remove coupon meridian10/i }))
    expect(onRemove).toHaveBeenCalled()
  })

  it('falls back to a derived description when coupon has none', () => {
    const noDesc: Coupon = { ...coupon, description: '' }
    render(<CouponBadge coupon={noDesc} />)
    expect(screen.getByText(/10% off/i)).toBeInTheDocument()
  })
})
