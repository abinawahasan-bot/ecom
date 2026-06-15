'use client'

import { CartPage } from '@/components/cart/cart-page'

export function CartPageClient() {
  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8">
      <CartPage
        checkoutHref="/checkout"
        checkoutLabel="Checkout"
        ctaHref="/shop"
        ctaLabel="Continue shopping"
      />
    </div>
  )
}
