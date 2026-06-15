'use client'

import { CheckoutPage } from '@/components/checkout/checkout-page'
import {
  sampleCountries,
  sampleShippingMethods,
  sampleTaxRates,
  sampleCoupons,
  samplePaymentMethods,
} from '@/components/checkout/checkout-data'

export function CheckoutPageClient() {
  return (
    <CheckoutPage
      countries={sampleCountries}
      shippingMethods={sampleShippingMethods}
      taxRates={sampleTaxRates}
      coupons={sampleCoupons}
      paymentMethods={samplePaymentMethods}
      cartHref="/cart"
      continueShoppingHref="/shop"
    />
  )
}
