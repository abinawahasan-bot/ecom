import { beforeEach, describe, expect, it } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { CheckoutPage } from './checkout-page'
import {
  sampleCountries,
  sampleShippingMethods,
  sampleTaxRates,
  sampleCoupons,
  samplePaymentMethods,
  sampleShippingAddress,
  sampleOrderItems,
} from './checkout-data'
import { useCartStore } from '@/components/cart/cart-store'
import { useCheckoutStore } from './checkout-store'
import { sampleOrder } from './checkout-data'

describe('CheckoutPage', () => {
  beforeEach(() => {
    useCartStore.getState().clear()
    useCheckoutStore.getState().reset()
  })

  it('shows an empty state when the cart is empty', () => {
    render(
      <CheckoutPage
        countries={sampleCountries}
        shippingMethods={sampleShippingMethods}
        taxRates={sampleTaxRates}
        coupons={sampleCoupons}
        paymentMethods={samplePaymentMethods}
      />,
    )
    expect(screen.getByText(/your bag is empty/i)).toBeInTheDocument()
  })

  it('renders the information step with address picker and contact form', () => {
    useCartStore.getState().add({
      productId: sampleOrderItems[0]!.productId,
      variantId: sampleOrderItems[0]!.variantId,
      slug: sampleOrderItems[0]!.slug,
      href: sampleOrderItems[0]!.href,
      name: sampleOrderItems[0]!.name,
      brand: sampleOrderItems[0]!.brand,
      image: { src: '/x.jpg', alt: 'X' },
      price: { amount: 248, currency: 'USD' },
      variant: { id: 'v-1', label: 'Size', value: 'M' },
    })
    render(
      <CheckoutPage
        countries={sampleCountries}
        shippingMethods={sampleShippingMethods}
        taxRates={sampleTaxRates}
        coupons={sampleCoupons}
        paymentMethods={samplePaymentMethods}
      />,
    )
    expect(screen.getByText(/shipping address/i)).toBeInTheDocument()
    expect(screen.getAllByLabelText(/email/i).length).toBeGreaterThan(0)
  })

  it('advances to the shipping step when the contact form is submitted', async () => {
    useCartStore.getState().add({
      productId: sampleOrderItems[0]!.productId,
      variantId: sampleOrderItems[0]!.variantId,
      slug: sampleOrderItems[0]!.slug,
      href: sampleOrderItems[0]!.href,
      name: sampleOrderItems[0]!.name,
      brand: sampleOrderItems[0]!.brand,
      image: { src: '/x.jpg', alt: 'X' },
      price: { amount: 248, currency: 'USD' },
      variant: { id: 'v-1', label: 'Size', value: 'M' },
    })
    useCheckoutStore.getState().setShippingAddress(sampleShippingAddress)
    const user = userEvent.setup()
    render(
      <CheckoutPage
        countries={sampleCountries}
        shippingMethods={sampleShippingMethods}
        taxRates={sampleTaxRates}
        coupons={sampleCoupons}
        paymentMethods={samplePaymentMethods}
      />,
    )
    const emailInput = screen.getAllByLabelText(/email/i).find(el => el.tagName === 'INPUT') as HTMLInputElement
    await user.type(emailInput, 'avery' + '@' + 'meridian.test')
    await user.click(screen.getByRole('button', { name: /continue to shipping/i }))
    expect(useCheckoutStore.getState().step).toBe('shipping')
  })

  it('shows the order confirmation when status is placed', () => {
    useCartStore.getState().add({
      productId: sampleOrderItems[0]!.productId,
      variantId: sampleOrderItems[0]!.variantId,
      slug: sampleOrderItems[0]!.slug,
      href: sampleOrderItems[0]!.href,
      name: sampleOrderItems[0]!.name,
      brand: sampleOrderItems[0]!.brand,
      image: { src: '/x.jpg', alt: 'X' },
      price: { amount: 248, currency: 'USD' },
      variant: { id: 'v-1', label: 'Size', value: 'M' },
    })
    useCheckoutStore.getState().placeOrder(sampleOrder)
    render(
      <CheckoutPage
        countries={sampleCountries}
        shippingMethods={sampleShippingMethods}
        taxRates={sampleTaxRates}
        coupons={sampleCoupons}
        paymentMethods={samplePaymentMethods}
      />,
    )
    expect(screen.getByText(/thank you for your order/i)).toBeInTheDocument()
  })
})
