'use client'

import { cn } from '@/lib/utils'
import { TaxDisplay } from './tax-display'
import { CouponBadge } from './coupon-badge'
import { formatAddress } from './address-helpers'
import type {
  Address,
  ContactInfo,
  Coupon,
  OrderItem,
  OrderTotals,
  PaymentMethod,
  ShippingMethod,
} from './checkout-types'

export interface CheckoutReviewProps {
  items: OrderItem[]
  contact: ContactInfo | null
  totals: OrderTotals
  shippingAddress: Address | null
  billingAddress: Address | null
  shippingMethod: ShippingMethod | null
  paymentMethod: PaymentMethod | null
  appliedCoupon?: Coupon | null
  notes?: string
  onEditInformation?: () => void
  onEditShippingAddress?: () => void
  onEditBillingAddress?: () => void
  onEditShippingMethod?: () => void
  onEditPaymentMethod?: () => void
  onRemoveCoupon?: () => void
  formatPrice?: (amount: number, currency: string) => string
  className?: string
}

export function CheckoutReview({
  items,
  contact,
  totals,
  shippingAddress,
  billingAddress,
  shippingMethod,
  paymentMethod,
  appliedCoupon,
  notes,
  onEditInformation,
  onEditShippingAddress,
  onEditBillingAddress,
  onEditShippingMethod,
  onEditPaymentMethod,
  onRemoveCoupon,
  formatPrice,
  className,
}: CheckoutReviewProps): React.ReactElement {
  const format = formatPrice ?? defaultFormatPrice

  return (
    <div className={cn('flex flex-col gap-6', className)}>
      <h2 className="font-serif text-xl text-ink-900">Review your order</h2>

      <Section title="Contact" {...(onEditInformation ? { onEdit: onEditInformation } : {})}>
        <p className="text-sm text-ink-700">{contact?.email ?? '—'}</p>
        {contact?.phone ? (
          <p className="text-xs text-ink-500">{contact.phone}</p>
        ) : null}
      </Section>

      <Section title="Shipping address" {...(onEditShippingAddress ? { onEdit: onEditShippingAddress } : {})}>
        {shippingAddress ? (
          <p className="whitespace-pre-line text-sm text-ink-700">
            {formatAddress(shippingAddress, { multiline: true })}
          </p>
        ) : (
          <p className="text-sm text-ink-500">Not provided</p>
        )}
      </Section>

      <Section title="Billing address" {...(onEditBillingAddress ? { onEdit: onEditBillingAddress } : {})}>
        {billingAddress ? (
          <p className="whitespace-pre-line text-sm text-ink-700">
            {formatAddress(billingAddress, { multiline: true })}
          </p>
        ) : (
          <p className="text-sm text-ink-500">Same as shipping</p>
        )}
      </Section>

      <Section title="Shipping method" {...(onEditShippingMethod ? { onEdit: onEditShippingMethod } : {})}>
        {shippingMethod ? (
          <div className="flex flex-col gap-0.5 text-sm text-ink-700">
            <span className="font-medium text-ink-900">
              {shippingMethod.name}
              <span className="ml-2 text-ink-700">
                {shippingMethod.free
                  ? 'Free'
                  : format(shippingMethod.price, shippingMethod.currency)}
              </span>
            </span>
            <span className="text-xs text-ink-500">{shippingMethod.description}</span>
          </div>
        ) : (
          <p className="text-sm text-ink-500">Not selected</p>
        )}
      </Section>

      <Section title="Payment method" {...(onEditPaymentMethod ? { onEdit: onEditPaymentMethod } : {})}>
        {paymentMethod ? (
          <p className="text-sm text-ink-700">{paymentMethod.name}</p>
        ) : (
          <p className="text-sm text-ink-500">Not selected</p>
        )}
      </Section>

      {appliedCoupon ? (
        <Section title="Discount">
          <CouponBadge
            coupon={appliedCoupon}
            {...(onRemoveCoupon ? { onRemove: onRemoveCoupon } : {})}
            showDescription
          />
        </Section>
      ) : null}

      <Section title="Order summary">
        <ul className="flex flex-col gap-2 text-sm">
          {items.map(item => (
            <li key={`${item.productId}-${item.variantId}`} className="flex items-start justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-ink-900">
                  {item.name}
                  {item.variant ? (
                    <span className="text-ink-500">
                      {' '}
                      · {item.variant.label}: {item.variant.value}
                    </span>
                  ) : null}
                </span>
                <span className="text-2xs uppercase tracking-wider text-ink-500">
                  Qty {item.quantity}
                </span>
              </div>
              <span className="font-medium text-ink-900">
                {format(item.lineTotal, totals.currency)}
              </span>
            </li>
          ))}
        </ul>
      </Section>

      {notes ? (
        <Section title="Order notes">
          <p className="whitespace-pre-line text-sm text-ink-700">{notes}</p>
        </Section>
      ) : null}

      <div className="border-t border-stone-200 pt-4">
        <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
          Totals
        </h3>
        <dl className="mt-3 flex flex-col gap-2 text-sm">
          <Row label="Subtotal" value={format(totals.subtotal, totals.currency)} />
          {totals.discount > 0 ? (
            <Row
              label="Discount"
              value={`−${format(totals.discount, totals.currency)}`}
              valueClassName="text-sage-700"
            />
          ) : null}
          <Row
            label="Shipping"
            value={
              totals.shipping === 0
                ? 'Free'
                : format(totals.shipping, totals.currency)
            }
          />
          <TaxDisplay
            breakdown={{
              lines: [
                {
                  label: 'Tax',
                  rate: totals.tax,
                  amount: totals.tax,
                  currency: totals.currency,
                  inclusive: false,
                },
              ],
              total: totals.tax,
              currency: totals.currency,
            }}
            inline
            className="border-y border-stone-200 py-2"
          />
          <Row
            label="Total"
            value={format(totals.total, totals.currency)}
            labelClassName="font-medium text-ink-900"
            valueClassName="text-lg font-medium text-ink-900"
          />
        </dl>
      </div>
    </div>
  )
}

interface SectionProps {
  title: string
  onEdit?: (() => void) | undefined
  children: React.ReactNode
}

function Section({ title, onEdit, children }: SectionProps): React.ReactElement {
  return (
    <section className="flex flex-col gap-2 border-t border-stone-200 pt-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-2xs font-semibold uppercase tracking-widest text-ink-500">
          {title}
        </h3>
        {onEdit ? (
          <button
            type="button"
            onClick={onEdit}
            className="text-2xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:text-ink-900 focus:outline-none focus-visible:underline"
          >
            Edit
          </button>
        ) : null}
      </div>
      {children}
    </section>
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

function defaultFormatPrice(amount: number, currency: string): string {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency,
    maximumFractionDigits: amount % 1 === 0 ? 0 : 2,
  }).format(amount)
}
