import type { Metadata } from 'next'
import { CheckoutPageClient } from './checkout-page-client'

export const metadata: Metadata = {
  title: 'Checkout — MERIDIAN',
  description: 'Complete your order.',
}

export default function CheckoutRoute() {
  return <CheckoutPageClient />
}
