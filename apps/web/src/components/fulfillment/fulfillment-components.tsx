'use client'

import * as React from 'react'
import { cn } from '@/lib/utils'
import { formatCurrencyAmount, formatDate } from './fulfillment-helpers'
import { useFulfillmentStore } from './fulfillment-store'
import type { OrderTrackingView, ShipmentView, ReturnView, RefundView, InvoiceView, FulfillmentTab } from './fulfillment-types'
import { SAMPLE_INVOICE } from './fulfillment-sample-data'

const TONE_CLASSES: Record<'neutral' | 'info' | 'success' | 'warning' | 'danger', string> = {
  neutral: 'bg-zinc-100 text-zinc-800 border-zinc-200',
  info: 'bg-blue-50 text-blue-800 border-blue-200',
  success: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  warning: 'bg-amber-50 text-amber-800 border-amber-200',
  danger: 'bg-rose-50 text-rose-800 border-rose-200',
}

export function FulfillmentStatusBadge({ status, label, tone, className }: { status: string; label: string; tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'; className?: string }): React.JSX.Element {
  return (
    <span data-testid={`badge-${status}`} data-status={status} className={cn('inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium', TONE_CLASSES[tone], className)}>
      {label}
    </span>
  )
}

export function FulfillmentTabBar({ tabs, activeTab, onChange }: { tabs: FulfillmentTab[]; activeTab: FulfillmentTab['id']; onChange: (id: FulfillmentTab['id']) => void }): React.JSX.Element {
  return (
    <div role="tablist" aria-label="Fulfillment tabs" className="flex flex-wrap gap-2 border-b border-zinc-200">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          role="tab"
          aria-selected={tab.id === activeTab}
          data-testid={`tab-${tab.id}`}
          onClick={() => onChange(tab.id)}
          className={cn('flex items-center gap-2 border-b-2 px-3 py-2 text-sm font-medium transition-colors', tab.id === activeTab ? 'border-zinc-900 text-zinc-900' : 'border-transparent text-zinc-500 hover:text-zinc-900')}
        >
          {tab.label}
          {tab.count > 0 ? <span className="rounded-full bg-zinc-100 px-2 py-0.5 text-xs text-zinc-700">{tab.count}</span> : null}
        </button>
      ))}
    </div>
  )
}

export function OrderTrackingTimeline({ tracking, className }: { tracking: OrderTrackingView; className?: string }): React.JSX.Element {
  const sorted = [...tracking.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
  return (
    <div data-testid="order-tracking-timeline" className={cn('relative space-y-4', className)}>
      {sorted.length === 0 ? (
        <p className="text-sm text-zinc-500" data-testid="tracking-empty">No tracking events yet.</p>
      ) : (
        <ol className="relative ml-4 border-l border-zinc-200">
          {sorted.map((event) => (
            <li key={event.id} data-testid="tracking-event" className="ml-6 pb-6 last:pb-0">
              <span className="absolute -left-2 mt-1.5 h-4 w-4 rounded-full border-2 border-white bg-blue-500" />
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-sm font-semibold text-zinc-900">{event.title}</h3>
                  <FulfillmentStatusBadge status={event.type} label={event.type.replace(/_/g, ' ')} tone="info" />
                </div>
                {event.description ? <p className="text-sm text-zinc-600">{event.description}</p> : null}
                <div className="flex flex-wrap gap-3 text-xs text-zinc-500">
                  {event.location ? <span>📍 {event.location}</span> : null}
                  <span>{formatDate(event.occurredAt)}</span>
                  <span>via {event.source}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      )}
    </div>
  )
}

export function OrderTrackingSummary({ tracking, className }: { tracking: OrderTrackingView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="order-tracking-summary" className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-zinc-900">Order {tracking.orderNumber}</h2>
          <p className="text-sm text-zinc-500">Tracking ID · {tracking.orderId}</p>
        </div>
        <FulfillmentStatusBadge status={tracking.status} label={tracking.statusLabel} tone={tracking.statusTone} />
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Current location</dt>
          <dd className="text-sm font-medium text-zinc-900">{tracking.currentLocation ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Estimated delivery</dt>
          <dd className="text-sm font-medium text-zinc-900">{formatDate(tracking.estimatedDelivery)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Carrier</dt>
          <dd className="text-sm font-medium text-zinc-900">{tracking.carrier ? tracking.carrier.toUpperCase() : '—'}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Tracking number</dt>
          <dd className="font-mono text-sm text-zinc-900">{tracking.trackingNumber ?? '—'}</dd>
        </div>
      </dl>
    </div>
  )
}

export function ShipmentTracker({ shipment, className }: { shipment: ShipmentView; className?: string }): React.JSX.Element {
  const sortedEvents = [...shipment.events].sort((a, b) => a.occurredAt.localeCompare(b.occurredAt))
  return (
    <div data-testid="shipment-tracker" data-shipment-id={shipment.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{shipment.carrierLabel}{shipment.carrierService ? ` · ${shipment.carrierService}` : ''}</h3>
          <a className="font-mono text-sm text-blue-700 hover:underline" data-testid="shipment-tracking-link" href={shipment.trackingUrl ?? '#'} target="_blank" rel="noopener noreferrer">
            {shipment.trackingNumber}
          </a>
        </div>
        <FulfillmentStatusBadge status={shipment.status} label={shipment.statusLabel} tone={shipment.statusTone} />
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Origin</dt>
          <dd className="text-sm text-zinc-900">{shipment.originLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Destination</dt>
          <dd className="text-sm text-zinc-900">{shipment.destinationLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Shipping</dt>
          <dd className="text-sm text-zinc-900">{formatCurrencyAmount(shipment.shippingCost, shipment.currency)} · {shipment.itemCount} item{shipment.itemCount === 1 ? '' : 's'}</dd>
        </div>
      </dl>
      {sortedEvents.length > 0 ? (
        <ol className="mt-4 space-y-2 border-t border-zinc-100 pt-4">
          {sortedEvents.map((event) => (
            <li key={event.id} data-testid="shipment-event" className="flex items-start gap-3 text-sm">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-blue-500" />
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <FulfillmentStatusBadge status={event.status} label={event.statusLabel} tone="info" />
                  <span className="text-zinc-600">{event.description}</span>
                </div>
                <div className="mt-1 flex flex-wrap gap-3 text-xs text-zinc-500">
                  {event.location ? <span>📍 {event.location}</span> : null}
                  {event.signedBy ? <span>Signed by · {event.signedBy}</span> : null}
                  <span>{formatDate(event.occurredAt)}</span>
                </div>
              </div>
            </li>
          ))}
        </ol>
      ) : (
        <p className="mt-3 text-sm text-zinc-500">No shipment events yet.</p>
      )}
    </div>
  )
}

export function ShipmentList({ shipments, onSelect, selectedId }: { shipments: ShipmentView[]; onSelect?: (id: string) => void; selectedId?: string | null }): React.JSX.Element {
  if (shipments.length === 0) {
    return <p data-testid="shipments-empty" className="text-sm text-zinc-500">No shipments for this order yet.</p>
  }
  return (
    <div data-testid="shipment-list" className="space-y-3">
      {shipments.map((shipment) => (
        <button
          type="button"
          key={shipment.id}
          onClick={() => onSelect?.(shipment.id)}
          className={cn('w-full rounded-lg border bg-white p-4 text-left transition-shadow', selectedId === shipment.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-zinc-200 hover:shadow-sm')}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-zinc-900">{shipment.trackingNumber}</span>
            <FulfillmentStatusBadge status={shipment.status} label={shipment.statusLabel} tone={shipment.statusTone} />
          </div>
          <p className="mt-1 text-sm text-zinc-600">{shipment.carrierLabel} · {shipment.itemCount} item{shipment.itemCount === 1 ? '' : 's'}</p>
        </button>
      ))}
    </div>
  )
}

export function ReturnList({ returns, onSelect, selectedId }: { returns: ReturnView[]; onSelect?: (id: string) => void; selectedId?: string | null }): React.JSX.Element {
  if (returns.length === 0) {
    return <p data-testid="returns-empty" className="text-sm text-zinc-500">No return requests for this order.</p>
  }
  return (
    <div data-testid="return-list" className="space-y-3">
      {returns.map((ret) => (
        <button type="button" key={ret.id} onClick={() => onSelect?.(ret.id)} className={cn('w-full rounded-lg border bg-white p-4 text-left', selectedId === ret.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-zinc-200 hover:shadow-sm')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-zinc-900">{ret.rmaNumber}</span>
            <FulfillmentStatusBadge status={ret.status} label={ret.statusLabel} tone={ret.statusTone} />
          </div>
          <p className="mt-1 text-sm text-zinc-600">{ret.primaryReasonLabel} · {ret.itemCount} item{ret.itemCount === 1 ? '' : 's'}</p>
          <p className="text-xs text-zinc-500">Refundable: {formatCurrencyAmount(ret.refundableAmount, ret.currency)} · Created {formatDate(ret.createdAt)}</p>
        </button>
      ))}
    </div>
  )
}

export function ReturnDetail({ ret, className }: { ret: ReturnView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="return-detail" data-return-id={ret.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{ret.rmaNumber}</h3>
          <p className="text-sm text-zinc-500">Order {ret.orderNumber}</p>
        </div>
        <FulfillmentStatusBadge status={ret.status} label={ret.statusLabel} tone={ret.statusTone} />
      </div>
      <dl className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Reason</dt>
          <dd className="text-sm text-zinc-900">{ret.primaryReasonLabel}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Item value</dt>
          <dd className="text-sm text-zinc-900">{formatCurrencyAmount(ret.totalItemValue, ret.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Refundable</dt>
          <dd className="text-sm font-semibold text-zinc-900">{formatCurrencyAmount(ret.refundableAmount, ret.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Restocking fee</dt>
          <dd className="text-sm text-zinc-900">{formatCurrencyAmount(ret.restockingFee, ret.currency)}</dd>
        </div>
      </dl>
      {ret.events.length > 0 ? (
        <ol className="mt-4 space-y-2 border-t border-zinc-100 pt-4">
          {ret.events.map((event) => (
            <li key={event.id} data-testid="return-event" className="text-sm text-zinc-700">
              <span className="text-zinc-500">{formatDate(event.occurredAt)}</span> · {event.description}
              {event.actorName ? <span className="text-zinc-500"> · {event.actorName}</span> : null}
            </li>
          ))}
        </ol>
      ) : null}
    </div>
  )
}

export function RefundList({ refunds }: { refunds: RefundView[] }): React.JSX.Element {
  if (refunds.length === 0) {
    return <p data-testid="refunds-empty" className="text-sm text-zinc-500">No refunds issued for this order.</p>
  }
  return (
    <div data-testid="refund-list" className="space-y-3">
      {refunds.map((refund) => (
        <div key={refund.id} data-testid="refund-row" data-refund-id={refund.id} className="rounded-lg border border-zinc-200 bg-white p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-zinc-900">{refund.refundNumber}</span>
            <FulfillmentStatusBadge status={refund.status} label={refund.statusLabel} tone={refund.statusTone} />
          </div>
          <p className="mt-1 text-sm text-zinc-600">{refund.methodLabel} · {refund.reasonLabel}</p>
          <p className="text-sm font-semibold text-zinc-900">{formatCurrencyAmount(refund.amount, refund.currency)}</p>
          {refund.description ? <p className="text-xs text-zinc-500">{refund.description}</p> : null}
          {refund.failureReason ? <p className="text-xs text-rose-600">Failed: {refund.failureReason}</p> : null}
        </div>
      ))}
    </div>
  )
}

export function InvoiceList({ invoices, onSelect, selectedId }: { invoices: InvoiceView[]; onSelect?: (id: string) => void; selectedId?: string | null }): React.JSX.Element {
  if (invoices.length === 0) {
    return <p data-testid="invoices-empty" className="text-sm text-zinc-500">No invoices for this order.</p>
  }
  return (
    <div data-testid="invoice-list" className="space-y-3">
      {invoices.map((invoice) => (
        <button type="button" key={invoice.id} onClick={() => onSelect?.(invoice.id)} className={cn('w-full rounded-lg border bg-white p-4 text-left', selectedId === invoice.id ? 'border-blue-500 ring-2 ring-blue-100' : 'border-zinc-200 hover:shadow-sm')}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="font-mono text-sm text-zinc-900">{invoice.invoiceNumber}</span>
            <FulfillmentStatusBadge status={invoice.status} label={invoice.statusLabel} tone={invoice.statusTone} />
          </div>
          <p className="mt-1 text-sm text-zinc-600">{invoice.itemCount} item{invoice.itemCount === 1 ? '' : 's'} · Due {formatDate(invoice.dueAt)}</p>
          <p className="text-sm font-semibold text-zinc-900">{formatCurrencyAmount(invoice.grandTotal, invoice.currency)}</p>
          {invoice.amountDue > 0 ? <p className="text-xs text-amber-700">Due now: {formatCurrencyAmount(invoice.amountDue, invoice.currency)}</p> : null}
        </button>
      ))}
    </div>
  )
}

export function InvoiceSummary({ invoice, className }: { invoice: InvoiceView; className?: string }): React.JSX.Element {
  return (
    <div data-testid="invoice-summary" data-invoice-id={invoice.id} className={cn('rounded-lg border border-zinc-200 bg-white p-4 shadow-sm', className)}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="text-base font-semibold text-zinc-900">{invoice.invoiceNumber}</h3>
          <p className="text-sm text-zinc-500">For order {invoice.orderNumber}</p>
        </div>
        <FulfillmentStatusBadge status={invoice.status} label={invoice.statusLabel} tone={invoice.statusTone} />
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
        <div>
          <dt className="text-xs uppercase text-zinc-500">Subtotal</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.subtotal, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Tax</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.taxTotal, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Shipping</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.shippingTotal, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Grand total</dt>
          <dd className="text-base font-semibold text-zinc-900">{formatCurrencyAmount(invoice.grandTotal, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Amount paid</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.amountPaid, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Refunded</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.amountRefunded, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Amount due</dt>
          <dd className="text-zinc-900">{formatCurrencyAmount(invoice.amountDue, invoice.currency)}</dd>
        </div>
        <div>
          <dt className="text-xs uppercase text-zinc-500">Payment terms</dt>
          <dd className="text-zinc-900">{invoice.paymentTerms}</dd>
        </div>
      </dl>
    </div>
  )
}

export function FulfillmentPage({
  orderId,
  orderNumber,
  tracking,
  shipments,
  returns,
  refunds,
  invoices,
  className,
}: {
  orderId: string
  orderNumber: string
  tracking?: OrderTrackingView | null
  shipments?: ShipmentView[]
  returns?: ReturnView[]
  refunds?: RefundView[]
  invoices?: InvoiceView[]
  className?: string
}): React.JSX.Element {
  const activeTab = useFulfillmentStore((s) => s.activeTab)
  const setActiveTab = useFulfillmentStore((s) => s.setActiveTab)
  const selectedShipmentId = useFulfillmentStore((s) => s.selectedShipmentId)
  const setSelectedShipment = useFulfillmentStore((s) => s.setSelectedShipment)
  const selectedReturnId = useFulfillmentStore((s) => s.selectedReturnId)
  const setSelectedReturn = useFulfillmentStore((s) => s.setSelectedReturn)
  const selectedInvoiceId = useFulfillmentStore((s) => s.selectedInvoiceId)
  const setSelectedInvoice = useFulfillmentStore((s) => s.setSelectedInvoice)

  const trackingView = tracking ?? null
  const shipmentList = shipments ?? []
  const returnList = returns ?? []
  const refundList = refunds ?? []
  const invoiceList = invoices ?? []

  const tabs: FulfillmentTab[] = [
    { id: 'tracking', label: 'Tracking', count: trackingView?.events.length ?? 0 },
    { id: 'shipments', label: 'Shipments', count: shipmentList.length },
    { id: 'returns', label: 'Returns', count: returnList.length },
    { id: 'refunds', label: 'Refunds', count: refundList.length },
    { id: 'invoices', label: 'Invoices', count: invoiceList.length },
  ]

  return (
    <div data-testid="fulfillment-page" data-order-id={orderId} className={cn('mx-auto max-w-5xl space-y-6 p-4 md:p-8', className)}>
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Order fulfillment</h1>
        <p className="text-sm text-zinc-500">Order {orderNumber}</p>
      </header>
      {trackingView ? <OrderTrackingSummary tracking={trackingView} /> : null}
      <FulfillmentTabBar tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
      {activeTab === 'tracking' && trackingView ? (
        <OrderTrackingTimeline tracking={trackingView} />
      ) : null}
      {activeTab === 'shipments' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <ShipmentList shipments={shipmentList} onSelect={setSelectedShipment} selectedId={selectedShipmentId} />
          {selectedShipmentId ? (
            <ShipmentTracker shipment={shipmentList.find((s) => s.id === selectedShipmentId) ?? shipmentList[0]!} />
          ) : (
            shipmentList[0] ? <ShipmentTracker shipment={shipmentList[0]} /> : null
          )}
        </div>
      ) : null}
      {activeTab === 'returns' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <ReturnList returns={returnList} onSelect={setSelectedReturn} selectedId={selectedReturnId} />
          {selectedReturnId ? (
            <ReturnDetail ret={returnList.find((r) => r.id === selectedReturnId) ?? returnList[0]!} />
          ) : (
            returnList[0] ? <ReturnDetail ret={returnList[0]} /> : null
          )}
        </div>
      ) : null}
      {activeTab === 'refunds' ? <RefundList refunds={refundList} /> : null}
      {activeTab === 'invoices' ? (
        <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
          <InvoiceList invoices={invoiceList} onSelect={setSelectedInvoice} selectedId={selectedInvoiceId} />
          {selectedInvoiceId ? (
            <InvoiceSummary invoice={invoiceList.find((i) => i.id === selectedInvoiceId) ?? invoiceList[0]!} />
          ) : (
            invoiceList[0] ? <InvoiceSummary invoice={invoiceList[0]} /> : null
          )}
        </div>
      ) : null}
      <p className="sr-only" data-testid="sample-currency">{SAMPLE_INVOICE.currency}</p>
    </div>
  )
}
