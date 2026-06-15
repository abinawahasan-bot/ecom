'use client'

import Link from 'next/link'
import { CheckCircle2, Package, Mail, Home } from 'lucide-react'
import { cn } from '@/lib/utils'
import type { Order, OrderItem, ShippingMethod } from './checkout-types'

export interface OrderConfirmationProps {
  order: Order
  className?: string
  emailAddress?: string
  estimatedDelivery?: string
  onContinueShoppingHref?: string
  onViewOrderHref?: string
}

export function OrderConfirmation({
  order,
  className,
  emailAddress,
  estimatedDelivery,
  onContinueShoppingHref = '/',
  onViewOrderHref,
}: OrderConfirmationProps): React.ReactElement {
  return (
    <div
      className={cn(
        'mx-auto flex w-full max-w-2xl flex-col items-center gap-6 py-8 text-center',
        className,
      )}
      role="status"
      aria-live="polite"
    >
      <CheckCircle2
        className="h-16 w-16 text-sage-700"
        aria-hidden={true}
        strokeWidth={1.25}
      />
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-3xl text-ink-900">Thank you for your order</h1>
        <p className="text-sm text-ink-700">
          Order <span className="font-medium text-ink-900">#{order.number ?? order.id}</span> has been placed.
        </p>
        {estimatedDelivery ? (
          <p className="text-xs text-ink-500">
            Estimated delivery: <span className="font-medium text-ink-700">{estimatedDelivery}</span>
          </p>
        ) : null}
      </div>

      <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3">
        <InfoCard
          icon={Mail}
          title="Confirmation"
          value={
            emailAddress
              ? `Sent to ${emailAddress}`
              : 'A receipt will be sent shortly'
          }
        />
        <InfoCard
          icon={Package}
          title="Order"
          value={`${countItems(order.items)} item${countItems(order.items) === 1 ? '' : 's'}`}
        />
        <InfoCard
          icon={Home}
          title="Shipping"
          value={methodLabel(order.shippingMethod)}
        />
      </div>

      <div className="flex flex-wrap items-center justify-center gap-3">
        {onViewOrderHref ? (
          <Link
            href={onViewOrderHref}
            className="inline-flex h-11 items-center justify-center rounded-sm border border-stone-300 bg-paper-50 px-6 text-xs font-medium uppercase tracking-wider text-ink-700 transition-colors hover:border-ink-900 hover:text-ink-900 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
          >
            View order
          </Link>
        ) : null}
        <Link
          href={onContinueShoppingHref}
          className="inline-flex h-11 items-center justify-center gap-1.5 rounded-sm bg-ink-900 px-6 text-xs font-medium uppercase tracking-wider text-paper-100 transition-colors hover:bg-ink-800 focus:outline-none focus-visible:ring-2 focus-visible:ring-ink-900 focus-visible:ring-offset-2"
        >
          Continue shopping
        </Link>
      </div>
    </div>
  )
}

interface InfoCardProps {
  icon: React.ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  title: string
  value: string
}

function InfoCard({ icon: Icon, title, value }: InfoCardProps): React.ReactElement {
  return (
    <div className="flex flex-col items-start gap-1 border border-stone-200 bg-paper-50 p-3 text-left">
      <div className="flex items-center gap-1.5 text-2xs font-semibold uppercase tracking-widest text-ink-500">
        <Icon className="h-3.5 w-3.5" aria-hidden={true} />
        {title}
      </div>
      <p className="text-sm text-ink-900">{value}</p>
    </div>
  )
}

function countItems(items: OrderItem[]): number {
  return items.reduce((acc, item) => acc + item.quantity, 0)
}

function methodLabel(method: ShippingMethod | null | undefined): string {
  if (!method) return 'Standard'
  return method.name
}
