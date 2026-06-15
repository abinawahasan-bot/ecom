import { describe, expect, it, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CheckoutReview } from './checkout-review'
import {
  sampleOrderItems,
  sampleShippingAddress,
  sampleShippingMethods,
  samplePaymentMethods,
} from './checkout-data'
import type { ContactInfo, OrderTotals } from './checkout-types'

const contact: ContactInfo = {
  email: 'avery' + '@' + 'meridian.test',
  phone: '+1 212 555 0190',
  marketingOptIn: false,
  createAccount: false,
}

const totals: OrderTotals = {
  subtotal: 843,
  savings: 47,
  discount: 0,
  shipping: 0,
  tax: 74.83,
  total: 917.83,
  currency: 'USD',
}

describe('CheckoutReview', () => {
  it('renders the contact, addresses, shipping, payment, and totals', () => {
    render(
      <CheckoutReview
        items={sampleOrderItems}
        contact={contact}
        totals={totals}
        shippingAddress={sampleShippingAddress}
        billingAddress={null}
        shippingMethod={sampleShippingMethods[1]!}
        paymentMethod={samplePaymentMethods[0]!}
        appliedCoupon={null}
      />,
    )
    expect(screen.getByText('Review your order')).toBeInTheDocument()
    expect(screen.getByText('avery' + '@' + 'meridian.test')).toBeInTheDocument()
    expect(screen.getByText(/482 Mercer Street/)).toBeInTheDocument()
    expect(screen.getByText('Express')).toBeInTheDocument()
    expect(screen.getByText('Credit or debit card')).toBeInTheDocument()
  })

  it('shows "Same as shipping" when billing address is null', () => {
    render(
      <CheckoutReview
        items={sampleOrderItems}
        contact={contact}
        totals={totals}
        shippingAddress={sampleShippingAddress}
        billingAddress={null}
        shippingMethod={null}
        paymentMethod={null}
        appliedCoupon={null}
      />,
    )
    expect(screen.getByText('Same as shipping')).toBeInTheDocument()
    expect(screen.getAllByText('Not selected').length).toBeGreaterThan(0)
  })

  it('renders the coupon badge and remove button', async () => {
    const onRemove = vi.fn()
    const user = userEvent.setup()
    render(
      <CheckoutReview
        items={sampleOrderItems}
        contact={contact}
        totals={totals}
        shippingAddress={sampleShippingAddress}
        billingAddress={null}
        shippingMethod={sampleShippingMethods[0]!}
        paymentMethod={samplePaymentMethods[0]!}
        appliedCoupon={{
          code: 'MERIDIAN10',
          label: '10% off',
          description: 'Save 10%',
          type: 'percentage',
          value: 10,
          appliesToShipping: false,
          active: true,
        }}
        onRemoveCoupon={onRemove}
      />,
    )
    expect(screen.getByText('MERIDIAN10')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: /remove coupon/i }))
    expect(onRemove).toHaveBeenCalled()
  })

  it('fires edit callbacks', async () => {
    const onEditShippingMethod = vi.fn()
    const user = userEvent.setup()
    render(
      <CheckoutReview
        items={sampleOrderItems}
        contact={contact}
        totals={totals}
        shippingAddress={sampleShippingAddress}
        billingAddress={null}
        shippingMethod={sampleShippingMethods[0]!}
        paymentMethod={samplePaymentMethods[0]!}
        appliedCoupon={null}
        onEditShippingMethod={onEditShippingMethod}
      />,
    )
    const buttons = screen.getAllByRole('button', { name: /edit/i })
    const editShipping = buttons.find(b => b.parentElement?.textContent?.includes('Shipping method'))
    expect(editShipping).toBeDefined()
    if (editShipping) await user.click(editShipping)
    expect(onEditShippingMethod).toHaveBeenCalled()
  })
})
