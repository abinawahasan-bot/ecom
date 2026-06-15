import type { Metadata } from 'next'
import { CartPageClient } from './cart-page-client'

export const metadata: Metadata = {
  title: 'Your bag — MERIDIAN',
  description: 'Review your items and proceed to checkout.',
}

export default function CartPage() {
  return <CartPageClient />
}
