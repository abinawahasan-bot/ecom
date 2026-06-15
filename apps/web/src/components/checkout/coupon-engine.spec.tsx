import { describe, expect, it, vi } from 'vitest'
import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CouponEngine } from './coupon-engine'
import { sampleCoupons, sampleOrderItems } from './checkout-data'
import type { Coupon } from './checkout-types'

const coupon: Coupon = sampleCoupons.find(c => c.code === 'MERIDIAN10')!

describe('CouponEngine', () => {
  it('renders the title and an input when no coupon is applied', () => {
    render(
      <CouponEngine
        coupons={sampleCoupons}
        items={sampleOrderItems}
        shipping={9.99}
        appliedCoupon={null}
        onApply={() => {}}
        onRemove={() => {}}
      />,
    )
    expect(screen.getByText(/promotion code/i)).toBeInTheDocument()
    expect(screen.getByPlaceholderText(/enter coupon code/i)).toBeInTheDocument()
  })

  it('renders the badge when a coupon is applied', () => {
    render(
      <CouponEngine
        coupons={sampleCoupons}
        items={sampleOrderItems}
        shipping={9.99}
        appliedCoupon={coupon}
        onApply={() => {}}
        onRemove={() => {}}
      />,
    )
    expect(screen.getByText('MERIDIAN10')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /remove coupon/i })).toBeInTheDocument()
  })

  it('shows an error for an unknown code', async () => {
    const onApply = vi.fn()
    const user = userEvent.setup()
    render(
      <CouponEngine
        coupons={sampleCoupons}
        items={sampleOrderItems}
        shipping={9.99}
        appliedCoupon={null}
        onApply={onApply}
        onRemove={() => {}}
      />,
    )
    await user.type(screen.getByPlaceholderText(/enter coupon code/i), 'NOPE')
    await user.click(screen.getByRole('button', { name: /apply/i }))
    await waitFor(() => {
      expect(screen.getByText(/coupon code not found/i)).toBeInTheDocument()
    })
    expect(onApply).not.toHaveBeenCalled()
  })

  it('calls onApply when a valid code is submitted', async () => {
    const onApply = vi.fn()
    const user = userEvent.setup()
    render(
      <CouponEngine
        coupons={sampleCoupons}
        items={sampleOrderItems}
        shipping={9.99}
        appliedCoupon={null}
        onApply={onApply}
        onRemove={() => {}}
      />,
    )
    await user.type(screen.getByPlaceholderText(/enter coupon code/i), 'meridian10')
    await user.click(screen.getByRole('button', { name: /apply/i }))
    await waitFor(() => {
      expect(onApply).toHaveBeenCalled()
    })
  })

  it('calls onRemove when the badge remove button is clicked', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(
      <CouponEngine
        coupons={sampleCoupons}
        items={sampleOrderItems}
        shipping={9.99}
        appliedCoupon={coupon}
        onApply={() => {}}
        onRemove={onRemove}
      />,
    )
    await user.click(screen.getByRole('button', { name: /remove coupon/i }))
    expect(onRemove).toHaveBeenCalled()
  })
})
