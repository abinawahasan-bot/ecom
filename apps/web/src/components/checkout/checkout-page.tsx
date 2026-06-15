'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import { CreditCard, ShieldCheck } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useCartStore } from '@/components/cart/cart-store'
import { useCheckout } from './use-checkout'
import { CheckoutStepper } from './checkout-stepper'
import { GuestCheckoutForm } from './guest-checkout-form'
import { AddressPicker } from './address-picker'
import { ShippingSelector } from './shipping-selector'
import { CouponEngine } from './coupon-engine'
import { CheckoutReview } from './checkout-review'
import { OrderConfirmation } from './order-confirmation'
import { calculateShipping } from './shipping-helpers'
import { calculateTax } from './tax-helpers'
import { applyCoupon } from './coupon-helpers'
import type {
  Address,
  ContactInfo,
  OrderItem,
  PaymentMethod,
} from './checkout-types'
import type { CartItem } from '@/components/cart/cart-types'

export interface CheckoutPageProps {
  countries: import('./checkout-types').Country[]
  shippingMethods: import('./checkout-types').ShippingMethod[]
  taxRates: import('./checkout-types').TaxRate[]
  coupons: import('./checkout-types').Coupon[]
  paymentMethods: PaymentMethod[]
  cartHref?: string
  continueShoppingHref?: string
  className?: string
}

function toOrderItems(items: CartItem[]): OrderItem[] {
  return items.map(i => ({
    productId: i.productId,
    variantId: i.variantId,
    slug: i.slug,
    href: i.href,
    name: i.name,
    brand: i.brand,
    image: { src: i.image.src, alt: i.image.alt },
    price: i.price.amount,
    ...(i.compareAtPrice ? { compareAtPrice: i.compareAtPrice.amount } : {}),
    quantity: i.quantity,
    variant: { id: i.variant.id, label: i.variant.label, value: i.variant.value },
    lineTotal: round2(i.price.amount * i.quantity),
  }))
}

function round2(value: number): number {
  return Math.round(value * 100) / 100
}

export function CheckoutPage({
  countries,
  shippingMethods,
  taxRates,
  coupons,
  paymentMethods,
  cartHref = '/cart',
  continueShoppingHref = '/',
  className,
}: CheckoutPageProps): React.ReactElement {
  const cartItems = useCartStore(s => s.items)
  const clearCart = useCartStore(s => s.clear)
  const checkout = useCheckout()

  const items = useMemo<OrderItem[]>(() => toOrderItems(cartItems), [cartItems])
  const currency = items[0]?.price != null
    ? cartItems[0]?.price.currency ?? 'USD'
    : 'USD'

  const [error, setError] = useState<string | null>(null)

  if (cartItems.length === 0 && checkout.status !== 'placed') {
    return (
      <div className={cn('mx-auto flex w-full max-w-2xl flex-col items-center gap-4 py-16 text-center', className)}>
        <h1 className="font-serif text-2xl text-ink-900">Your bag is empty</h1>
        <p className="text-sm text-ink-500">Add items to your bag before checking out.</p>
        <Link
          href={continueShoppingHref}
          className="inline-flex h-11 items-center justify-center rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800"
        >
          Continue shopping
        </Link>
      </div>
    )
  }

  if (checkout.status === 'placed' && checkout.lastOrder) {
    const placedShippingMethod = checkout.lastOrder.shippingMethod
    return (
      <div className={cn('mx-auto w-full max-w-3xl px-4 py-8', className)}>
        <OrderConfirmation
          order={checkout.lastOrder}
          emailAddress={checkout.lastOrder.contact.email}
          {...(placedShippingMethod
            ? {
                estimatedDelivery: calculateShipping(
                  placedShippingMethod,
                  checkout.lastOrder.items,
                  { address: checkout.lastOrder.shippingAddress },
                ).estimatedDelivery,
              }
            : {})}
          onContinueShoppingHref={continueShoppingHref}
        />
      </div>
    )
  }

  const subtotal = items.reduce((acc, i) => acc + i.lineTotal, 0)
  const couponApplied = checkout.appliedCoupon
    ? applyCoupon(checkout.appliedCoupon, items, 0)
    : null
  const discount = couponApplied?.amount ?? 0
  const shippingAddress: Address | null = checkout.shippingAddress
  const shippingMethod = checkout.shippingMethod
  const shippingQuote = shippingMethod
    ? calculateShipping(shippingMethod, items, {
        ...(shippingAddress ? { address: shippingAddress } : {}),
      })
    : null
  const shippingCost = shippingQuote && shippingMethod
    ? (shippingQuote.unavailable ? shippingMethod.price : shippingQuote.price)
    : 0
  const taxBreakdown = shippingAddress
    ? calculateTax({
        items,
        address: shippingAddress,
        shipping: shippingCost,
        shippingCurrency: currency,
        taxRates,
        ...(discount > 0 ? { discount } : {}),
      })
    : { lines: [], total: 0, currency }
  const total = round2(subtotal - discount + shippingCost + taxBreakdown.total)
  const freeShippingCouponActive = checkout.appliedCoupon?.type === 'free_shipping'

  const handleContactSubmit = (contact: ContactInfo): void => {
    checkout.setContact(contact)
    checkout.nextStep()
  }

  const handleAddressSelect = (address: Address): void => {
    checkout.setShippingAddress(address)
    if (checkout.billingSameAsShipping) {
      checkout.setBillingAddress(address)
    }
  }

  const handleShippingNext = (): void => {
    if (!shippingMethod) {
      setError('Select a shipping method to continue.')
      return
    }
    setError(null)
    checkout.nextStep()
  }

  const handlePaymentNext = (): void => {
    if (!checkout.paymentMethod) {
      setError('Select a payment method to continue.')
      return
    }
    setError(null)
    checkout.nextStep()
  }

  const handlePlaceOrder = (): void => {
    if (!checkout.contact || !shippingAddress || !shippingMethod || !checkout.paymentMethod) {
      setError('Some required information is missing.')
      return
    }
    checkout.setStatus('submitting')
    const order: import('./checkout-types').Order = {
      id: `ord-meridian-${Date.now()}`,
      number: `MR-${Math.floor(1000 + Math.random() * 9000)}`,
      status: 'pending',
      items,
      contact: checkout.contact,
      shippingAddress,
      ...(checkout.billingSameAsShipping || !checkout.billingAddress
        ? {}
        : { billingAddress: checkout.billingAddress }),
      shippingMethod,
      paymentMethod: checkout.paymentMethod,
      totals: {
        subtotal,
        savings: 0,
        discount,
        shipping: shippingCost,
        tax: taxBreakdown.total,
        total,
        currency,
      },
      ...(checkout.appliedCoupon ? { couponCode: checkout.appliedCoupon.code } : {}),
      ...(checkout.notes ? { notes: checkout.notes } : {}),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }
    checkout.placeOrder(order)
    clearCart()
  }

  return (
    <div className={cn('mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8', className)}>
      <CheckoutStepper
        currentStep={checkout.step}
        onStepClick={checkout.setStep}
      />

      <div className="grid gap-8 lg:grid-cols-[1fr_360px]">
        <main className="flex flex-col gap-6">
          {checkout.step === 'information' ? (
            <div className="flex flex-col gap-6">
              <AddressPicker
                countries={countries}
                value={checkout.shippingAddress}
                onChange={handleAddressSelect}
                title="Shipping address"
                type="shipping"
                formId="info-address"
              />
              <div className="border-t border-stone-200 pt-4">
                <GuestCheckoutForm
                  {...(checkout.contact ? { initialContact: checkout.contact } : {})}
                  onSubmit={handleContactSubmit}
                  formId="info-contact"
                />
              </div>
            </div>
          ) : null}

          {checkout.step === 'shipping' ? (
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-ink-900">Shipping</h2>
                <button
                  type="button"
                  onClick={() => checkout.setStep('information')}
                  className="text-2xs font-medium uppercase tracking-wider text-ink-700 hover:text-ink-900"
                >
                  Edit information
                </button>
              </div>
              <ShippingSelector
                methods={shippingMethods}
                items={items}
                address={shippingAddress}
                currency={currency}
                {...(checkout.appliedCoupon ? { appliedCoupon: checkout.appliedCoupon } : {})}
                {...(checkout.shippingMethod?.id
                  ? { selectedMethodId: checkout.shippingMethod.id }
                  : {})}
                onSelect={checkout.setShippingMethod}
              />
              <CouponEngine
                coupons={coupons}
                items={items}
                shipping={shippingCost}
                appliedCoupon={checkout.appliedCoupon}
                onApply={checkout.applyCoupon}
                onRemove={checkout.removeCoupon}
              />
              {error ? (
                <p className="text-2xs text-ember-700" role="alert">{error}</p>
              ) : null}
              <button
                type="button"
                onClick={handleShippingNext}
                className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800 sm:w-auto"
              >
                Continue to payment
              </button>
            </div>
          ) : null}

          {checkout.step === 'payment' ? (
            <div className="flex flex-col gap-6">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl text-ink-900">Payment</h2>
                <button
                  type="button"
                  onClick={() => checkout.setStep('shipping')}
                  className="text-2xs font-medium uppercase tracking-wider text-ink-700 hover:text-ink-900"
                >
                  Edit shipping
                </button>
              </div>
              <ul role="radiogroup" aria-label="Payment method" className="flex flex-col gap-2">
                {paymentMethods.map(method => {
                  const selected = checkout.paymentMethod?.id === method.id
                  return (
                    <li key={method.id}>
                      <button
                        type="button"
                        onClick={() => checkout.setPaymentMethod(method)}
                        aria-pressed={selected}
                        className={cn(
                          'flex w-full items-start gap-3 border p-4 text-left transition-colors',
                          selected
                            ? 'border-ink-900 bg-paper-100'
                            : 'border-stone-200 bg-paper-50 hover:border-stone-300',
                        )}
                      >
                        <CreditCard className="h-5 w-5 text-ink-700" aria-hidden={true} />
                        <span className="flex flex-1 flex-col">
                          <span className="text-sm font-medium text-ink-900">{method.name}</span>
                          <span className="text-xs text-ink-500">{method.description}</span>
                        </span>
                        {method.processingFee ? (
                          <span className="text-2xs uppercase tracking-wider text-ink-500">
                            +{currency} {method.processingFee.toFixed(2)} fee
                          </span>
                        ) : null}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {error ? (
                <p className="text-2xs text-ember-700" role="alert">{error}</p>
              ) : null}
              <button
                type="button"
                onClick={handlePaymentNext}
                className="inline-flex h-11 w-full items-center justify-center rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800 sm:w-auto"
              >
                Review order
              </button>
            </div>
          ) : null}

          {checkout.step === 'review' ? (
            <div className="flex flex-col gap-6">
              <CheckoutReview
                items={items}
                contact={checkout.contact}
                totals={{
                  subtotal,
                  savings: 0,
                  discount,
                  shipping: shippingCost,
                  tax: taxBreakdown.total,
                  total,
                  currency,
                }}
                shippingAddress={shippingAddress}
                billingAddress={checkout.billingSameAsShipping ? null : checkout.billingAddress}
                shippingMethod={shippingMethod}
                paymentMethod={checkout.paymentMethod}
                {...(checkout.appliedCoupon ? { appliedCoupon: checkout.appliedCoupon } : {})}
                {...(checkout.notes ? { notes: checkout.notes } : {})}
                onEditInformation={() => checkout.setStep('information')}
                onEditShippingAddress={() => checkout.setStep('information')}
                onEditBillingAddress={() => checkout.setStep('information')}
                onEditShippingMethod={() => checkout.setStep('shipping')}
                onEditPaymentMethod={() => checkout.setStep('payment')}
                {...(checkout.removeCoupon ? { onRemoveCoupon: checkout.removeCoupon } : {})}
              />
              <div className="flex flex-col gap-1">
                <label htmlFor="checkout-notes" className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
                  Order notes (optional)
                </label>
                <textarea
                  id="checkout-notes"
                  rows={3}
                  value={checkout.notes}
                  onChange={e => checkout.setNotes(e.target.value)}
                  className="rounded-sm border border-stone-300 bg-paper-50 px-3 py-2 text-sm text-ink-900 focus:border-ink-900 focus:outline-none focus:ring-1 focus:ring-ink-900"
                />
              </div>
              {error ? (
                <p className="text-2xs text-ember-700" role="alert">{error}</p>
              ) : null}
              <button
                type="button"
                onClick={handlePlaceOrder}
                className="inline-flex h-12 w-full items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 hover:bg-ink-800 sm:w-auto"
              >
                <ShieldCheck className="h-4 w-4" aria-hidden={true} />
                Place order
              </button>
            </div>
          ) : null}
        </main>

        <aside className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <div className="border border-stone-200 bg-paper-50 p-4">
            <h3 className="font-serif text-lg text-ink-900">Order summary</h3>
            <ul className="mt-3 flex flex-col gap-2 text-sm">
              {items.map(item => (
                <li
                  key={`${item.productId}-${item.variantId}`}
                  className="flex items-start justify-between gap-3"
                >
                  <span className="text-ink-700">
                    {item.name}
                    <span className="ml-2 text-2xs uppercase tracking-wider text-ink-500">
                      × {item.quantity}
                    </span>
                  </span>
                  <span className="font-medium text-ink-900">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency,
                      maximumFractionDigits: item.lineTotal % 1 === 0 ? 0 : 2,
                    }).format(item.lineTotal)}
                  </span>
                </li>
              ))}
            </ul>
            <dl className="mt-4 flex flex-col gap-2 border-t border-stone-200 pt-3 text-sm">
              <Row label="Subtotal" value={formatPrice(subtotal, currency)} />
              {discount > 0 ? (
                <Row
                  label="Discount"
                  value={`−${formatPrice(discount, currency)}`}
                  valueClassName="text-sage-700"
                />
              ) : null}
              <Row
                label="Shipping"
                value={freeShippingCouponActive ? 'Free' : formatPrice(shippingCost, currency)}
              />
              <Row label="Tax" value={formatPrice(taxBreakdown.total, currency)} />
              <Row
                label="Total"
                value={formatPrice(total, currency)}
                labelClassName="font-medium text-ink-900"
                valueClassName="text-lg font-medium text-ink-900"
              />
            </dl>
            <Link
              href={cartHref}
              className="mt-4 inline-flex w-full items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-4 py-2 text-2xs font-medium uppercase tracking-wider text-ink-700 hover:border-ink-900 hover:text-ink-900"
            >
              Edit bag
            </Link>
          </div>
        </aside>
      </div>
    </div>
  )
}

interface RowProps {
  label: string
  value: string
  labelClassName?: string
  valueClassName?: string
}

function Row({ label, value, labelClassName, valueClassName }: RowProps): React.ReactElement {
  return (
    <div className="flex items-center justify-between gap-2">
      <dt className={cn('text-ink-700', labelClassName)}>{label}</dt>
      <dd className={cn('font-medium text-ink-900', valueClassName)}>{value}</dd>
    </div>
  )
}

function formatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
