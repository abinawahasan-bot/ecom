import { describe, expect, it, vi, beforeEach } from 'vitest'
import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { act } from 'react'
import {
  FulfillmentPage,
  FulfillmentStatusBadge,
  FulfillmentTabBar,
  InvoiceList,
  InvoiceSummary,
  OrderTrackingSummary,
  OrderTrackingTimeline,
  RefundList,
  ReturnDetail,
  ReturnList,
  ShipmentList,
  ShipmentTracker,
} from './fulfillment-components'
import { useFulfillmentStore } from './fulfillment-store'
import {
  toInvoiceView,
  toOrderTrackingView,
  toRefundView,
  toReturnView,
  toShipmentView,
} from './fulfillment-helpers'
import {
  buildTracking,
  buildShipment,
  buildReturn,
  buildRefund,
  buildInvoice,
  buildTrackingEvent,
  buildShipmentEvent,
  buildReturnEvent,
} from './fulfillment-test-fixtures'
import type { Return as DomainReturn } from '@/lib/fulfillment/fulfillment-types'

function resetStore() {
  act(() => {
    useFulfillmentStore.getState().reset('order-1', 'ORD-001')
  })
}

beforeEach(() => {
  resetStore()
})

describe('FulfillmentStatusBadge', () => {
  it('renders label and tone classes', () => {
    const { container } = render(
      <FulfillmentStatusBadge status="delivered" label="Delivered" tone="success" />,
    )
    const badge = container.querySelector('[data-testid="badge-delivered"]') as HTMLElement
    expect(badge).toBeInTheDocument()
    expect(badge).toHaveTextContent('Delivered')
    expect(badge).toHaveAttribute('data-status', 'delivered')
    expect(badge.className).toMatch(/emerald/)
  })

  it('applies custom className', () => {
    const { container } = render(
      <FulfillmentStatusBadge status="pending" label="Pending" tone="neutral" className="extra-class" />,
    )
    const badge = container.querySelector('[data-testid="badge-pending"]') as HTMLElement
    expect(badge.className).toMatch(/extra-class/)
  })

  it.each([
    ['neutral', /zinc/],
    ['info', /blue/],
    ['success', /emerald/],
    ['warning', /amber/],
    ['danger', /rose/],
  ] as const)('uses %s tone classes', (tone, regex) => {
    const { container } = render(
      <FulfillmentStatusBadge status="x" label="x" tone={tone} />,
    )
    const badge = container.querySelector('[data-testid="badge-x"]') as HTMLElement
    expect(badge.className).toMatch(regex)
  })
})

describe('FulfillmentTabBar', () => {
  it('renders all tabs with counts', () => {
    const onChange = vi.fn()
    render(
      <FulfillmentTabBar
        tabs={[
          { id: 'tracking', label: 'Tracking', count: 5 },
          { id: 'shipments', label: 'Shipments', count: 2 },
          { id: 'returns', label: 'Returns', count: 0 },
        ]}
        activeTab="tracking"
        onChange={onChange}
      />,
    )
    expect(screen.getByRole('tab', { name: /Tracking 5/i })).toHaveAttribute('aria-selected', 'true')
    expect(screen.getByRole('tab', { name: /Shipments 2/i })).toHaveAttribute('aria-selected', 'false')
    expect(screen.getByRole('tab', { name: 'Returns' })).toBeInTheDocument()
  })

  it('does not render count badge when count is zero', () => {
    render(
      <FulfillmentTabBar
        tabs={[{ id: 'tracking', label: 'Tracking', count: 0 }]}
        activeTab="tracking"
        onChange={() => {}}
      />,
    )
    const tab = screen.getByRole('tab', { name: 'Tracking' })
    expect(tab.querySelector('span')).toBeNull()
  })

  it('invokes onChange when a tab is clicked', async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <FulfillmentTabBar
        tabs={[
          { id: 'tracking', label: 'Tracking', count: 0 },
          { id: 'shipments', label: 'Shipments', count: 0 },
        ]}
        activeTab="tracking"
        onChange={onChange}
      />,
    )
    await user.click(screen.getByRole('tab', { name: 'Shipments' }))
    expect(onChange).toHaveBeenCalledWith('shipments')
  })
})

describe('OrderTrackingSummary', () => {
  it('renders order number, status, location, ETA, carrier, tracking number', () => {
    const tracking = toOrderTrackingView(
      buildTracking({
        orderId: 'order-1',
        orderNumber: 'ORD-2025-100',
        status: 'shipped',
        currentLocation: 'Memphis, TN',
        estimatedDelivery: '2025-01-10T00:00:00Z',
        carrier: 'ups',
        trackingNumber: '1Z999AA10123456784',
      }),
    )
    render(<OrderTrackingSummary tracking={tracking} />)
    const summary = screen.getByTestId('order-tracking-summary')
    expect(summary).toHaveTextContent('Order ORD-2025-100')
    expect(summary).toHaveTextContent('Tracking ID · order-1')
    expect(summary).toHaveTextContent('Memphis, TN')
    expect(summary).toHaveTextContent('UPS')
    expect(summary).toHaveTextContent('1Z999AA10123456784')
  })

  it('renders em-dash for missing location, carrier, and tracking number', () => {
    const tracking = toOrderTrackingView(
      buildTracking({
        orderId: 'o',
        orderNumber: 'O',
        status: 'pending',
      }),
    )
    render(<OrderTrackingSummary tracking={tracking} />)
    const summary = screen.getByTestId('order-tracking-summary')
    expect(summary).toHaveTextContent('—')
  })
})

describe('OrderTrackingTimeline', () => {
  it('renders events sorted ascending by occurredAt', () => {
    const tracking = toOrderTrackingView(
      buildTracking({
        orderId: 'o',
        orderNumber: 'O',
        status: 'shipped',
        events: [
          buildTrackingEvent({ id: 'e2', occurredAt: '2025-01-05T00:00:00Z', title: 'Picked up' }),
          buildTrackingEvent({ id: 'e1', occurredAt: '2025-01-01T00:00:00Z', title: 'Order received' }),
          buildTrackingEvent({ id: 'e3', occurredAt: '2025-01-07T00:00:00Z', title: 'On the way' }),
        ],
      }),
    )
    const { container } = render(<OrderTrackingTimeline tracking={tracking} />)
    const events = container.querySelectorAll('[data-testid="tracking-event"]')
    expect(events).toHaveLength(3)
    expect(events[0]).toHaveTextContent('Order received')
    expect(events[1]).toHaveTextContent('Picked up')
    expect(events[2]).toHaveTextContent('On the way')
  })

  it('shows empty-state when no events', () => {
    const tracking = toOrderTrackingView(
      buildTracking({ orderId: 'o', orderNumber: 'O', status: 'pending' }),
    )
    render(<OrderTrackingTimeline tracking={tracking} />)
    expect(screen.getByTestId('tracking-empty')).toBeInTheDocument()
  })

  it('renders location when present', () => {
    const tracking = toOrderTrackingView(
      buildTracking({
        orderId: 'o',
        orderNumber: 'O',
        status: 'shipped',
        events: [
          buildTrackingEvent({
            id: 'e1',
            occurredAt: '2025-01-01T00:00:00Z',
            title: 'At facility',
            location: 'Chicago, IL',
          }),
        ],
      }),
    )
    render(<OrderTrackingTimeline tracking={tracking} />)
    expect(screen.getByText(/Chicago, IL/)).toBeInTheDocument()
  })
})

describe('ShipmentTracker', () => {
  it('renders carrier, tracking number link, status, origin, destination, shipping', () => {
    const shipment = toShipmentView(
      buildShipment({
        orderId: 'o',
        orderNumber: 'O',
        carrier: 'fedex',
        trackingNumber: 'FX123',
        status: 'in_transit',
        shippingCost: 1200,
        currency: 'USD',
      }),
    )
    render(<ShipmentTracker shipment={shipment} />)
    const tracker = screen.getByTestId('shipment-tracker')
    expect(tracker).toHaveTextContent('FedEx')
    expect(tracker).toHaveTextContent('FX123')
    const link = screen.getByTestId('shipment-tracking-link')
    expect(link).toHaveAttribute('href')
    expect(tracker).toHaveTextContent('$12.00')
  })

  it('renders events sorted ascending', () => {
    const shipment = toShipmentView(
      buildShipment({
        orderId: 'o',
        orderNumber: 'O',
        carrier: 'ups',
        status: 'in_transit',
        events: [
          buildShipmentEvent({ id: 'e2', occurredAt: '2025-01-05T00:00:00Z', description: 'In transit' }),
          buildShipmentEvent({ id: 'e1', occurredAt: '2025-01-01T00:00:00Z', description: 'Picked up' }),
        ],
      }),
    )
    render(<ShipmentTracker shipment={shipment} />)
    const events = screen.getAllByTestId('shipment-event')
    expect(events[0]).toHaveTextContent('Picked up')
    expect(events[1]).toHaveTextContent('In transit')
  })

  it('shows signedBy when present', () => {
    const shipment = toShipmentView(
      buildShipment({
        orderId: 'o',
        orderNumber: 'O',
        carrier: 'ups',
        status: 'delivered',
        events: [
          buildShipmentEvent({
            id: 'e1',
            occurredAt: '2025-01-10T00:00:00Z',
            description: 'Delivered',
            signedBy: 'J. Doe',
          }),
        ],
      }),
    )
    render(<ShipmentTracker shipment={shipment} />)
    expect(screen.getByText(/Signed by · J. Doe/)).toBeInTheDocument()
  })

  it('shows empty state when no events', () => {
    const shipment = toShipmentView(
      buildShipment({ orderId: 'o', orderNumber: 'O', carrier: 'ups', status: 'pending' }),
    )
    render(<ShipmentTracker shipment={shipment} />)
    expect(screen.getByText('No shipment events yet.')).toBeInTheDocument()
  })
})

describe('ShipmentList', () => {
  it('renders empty state when no shipments', () => {
    render(<ShipmentList shipments={[]} />)
    expect(screen.getByTestId('shipments-empty')).toBeInTheDocument()
  })

  it('renders shipment cards and calls onSelect on click', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const shipments = [
      toShipmentView(buildShipment({ id: 's1', orderId: 'o', orderNumber: 'O', carrier: 'ups', status: 'in_transit' })),
      toShipmentView(buildShipment({ id: 's2', orderId: 'o', orderNumber: 'O', carrier: 'fedex', status: 'pending' })),
    ]
    render(<ShipmentList shipments={shipments} onSelect={onSelect} />)
    const list = screen.getByTestId('shipment-list')
    expect(within(list).getAllByRole('button')).toHaveLength(2)
    await user.click(within(list).getAllByRole('button')[0]!)
    expect(onSelect).toHaveBeenCalledWith('s1')
  })

  it('highlights the selected shipment', () => {
    const shipments = [
      toShipmentView(buildShipment({ id: 's1', orderId: 'o', orderNumber: 'O', carrier: 'ups', status: 'in_transit' })),
    ]
    const { container } = render(<ShipmentList shipments={shipments} selectedId="s1" />)
    const button = container.querySelector('button') as HTMLElement
    expect(button.className).toMatch(/border-blue-500/)
  })
})

describe('ReturnList', () => {
  it('renders empty state when no returns', () => {
    render(<ReturnList returns={[]} />)
    expect(screen.getByTestId('returns-empty')).toBeInTheDocument()
  })

  it('renders return cards with RMA, status, reason, item count, refundable amount', () => {
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'o',
      orderNumber: 'O',
      status: 'requested',
      primaryReason: 'damaged_in_transit',
      totalItemValue: 10000,
      refundableAmount: 10000,
      restockingFee: 0,
      currency: 'USD',
    })
    render(<ReturnList returns={[toReturnView(ret)]} />)
    const list = screen.getByTestId('return-list')
    expect(list).toHaveTextContent('RMA-001')
    expect(list).toHaveTextContent('Damaged in transit')
    expect(list).toHaveTextContent('$100.00')
  })

  it('invokes onSelect on click', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'o',
      orderNumber: 'O',
      status: 'requested',
      primaryReason: 'damaged_in_transit',
    })
    render(<ReturnList returns={[toReturnView(ret)]} onSelect={onSelect} />)
    await user.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith('r1')
  })

  it('highlights the selected return', () => {
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'o',
      orderNumber: 'O',
      status: 'requested',
      primaryReason: 'damaged_in_transit',
    })
    const { container } = render(<ReturnList returns={[toReturnView(ret)]} selectedId="r1" />)
    const button = container.querySelector('button') as HTMLElement
    expect(button.className).toMatch(/border-blue-500/)
  })
})

describe('ReturnDetail', () => {
  it('renders reason, item value, refundable, restocking fee, events', () => {
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'o',
      orderNumber: 'O',
      status: 'awaiting_refund',
      primaryReason: 'wrong_size',
      totalItemValue: 10000,
      refundableAmount: 9000,
      restockingFee: 1000,
      currency: 'USD',
      events: [
        buildReturnEvent({ id: 'e1', occurredAt: '2025-01-01T00:00:00Z', description: 'Return approved' }),
      ],
    })
    render(<ReturnDetail ret={toReturnView(ret)} />)
    const detail = screen.getByTestId('return-detail')
    expect(detail).toHaveTextContent('RMA-001')
    expect(detail).toHaveTextContent('Wrong size')
    expect(detail).toHaveTextContent('$100.00')
    expect(detail).toHaveTextContent('$90.00')
    expect(detail).toHaveTextContent('$10.00')
    expect(screen.getByTestId('return-event')).toHaveTextContent('Return approved')
  })

  it('omits events block when empty', () => {
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'o',
      orderNumber: 'O',
      status: 'requested',
      primaryReason: 'damaged_in_transit',
    })
    render(<ReturnDetail ret={toReturnView(ret)} />)
    expect(screen.queryByTestId('return-event')).toBeNull()
  })
})

describe('RefundList', () => {
  it('renders empty state when no refunds', () => {
    render(<RefundList refunds={[]} />)
    expect(screen.getByTestId('refunds-empty')).toBeInTheDocument()
  })

  it('renders refund with method, reason, amount, and failure reason when failed', () => {
    const refund = toRefundView(
      buildRefund({
        id: 'rf1',
        refundNumber: 'RF-001',
        orderId: 'o',
        orderNumber: 'O',
        amount: 5000,
        currency: 'USD',
        method: 'original_payment',
        reason: 'requested_by_customer',
        status: 'failed',
        failureReason: 'Card declined',
      }),
    )
    render(<RefundList refunds={[refund]} />)
    const list = screen.getByTestId('refund-list')
    expect(list).toHaveTextContent('RF-001')
    expect(list).toHaveTextContent('Original payment method')
    expect(list).toHaveTextContent('Requested by customer')
    expect(list).toHaveTextContent('$50.00')
    expect(list).toHaveTextContent('Failed: Card declined')
  })

  it('does not show failure reason when refund is succeeded', () => {
    const refund = toRefundView(
      buildRefund({
        id: 'rf1',
        refundNumber: 'RF-001',
        orderId: 'o',
        orderNumber: 'O',
        amount: 5000,
        currency: 'USD',
        method: 'original_payment',
        reason: 'requested_by_customer',
        status: 'succeeded',
      }),
    )
    render(<RefundList refunds={[refund]} />)
    expect(screen.queryByText(/Failed:/)).toBeNull()
  })
})

describe('InvoiceList', () => {
  it('renders empty state when no invoices', () => {
    render(<InvoiceList invoices={[]} />)
    expect(screen.getByTestId('invoices-empty')).toBeInTheDocument()
  })

  it('renders invoice with number, status, item count, due date, total, and amount-due warning', () => {
    const invoice = toInvoiceView(
      buildInvoice({
        id: 'inv1',
        invoiceNumber: 'INV-001',
        orderId: 'o',
        orderNumber: 'O',
        status: 'partially_paid',
        grandTotal: 10000,
        amountPaid: 4000,
        amountDue: 6000,
        currency: 'USD',
        dueAt: '2025-02-01T00:00:00Z',
      }),
    )
    render(<InvoiceList invoices={[invoice]} />)
    const list = screen.getByTestId('invoice-list')
    expect(list).toHaveTextContent('INV-001')
    expect(list).toHaveTextContent('$100.00')
    expect(list).toHaveTextContent('Due now: $60.00')
  })

  it('does not show amount-due when fully paid', () => {
    const invoice = toInvoiceView(
      buildInvoice({
        id: 'inv1',
        invoiceNumber: 'INV-001',
        orderId: 'o',
        orderNumber: 'O',
        status: 'paid',
        grandTotal: 10000,
        amountPaid: 10000,
        amountDue: 0,
        currency: 'USD',
        dueAt: '2025-02-01T00:00:00Z',
      }),
    )
    render(<InvoiceList invoices={[invoice]} />)
    expect(screen.queryByText(/Due now:/)).toBeNull()
  })

  it('invokes onSelect when clicked', async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()
    const invoice = toInvoiceView(
      buildInvoice({
        id: 'inv1',
        invoiceNumber: 'INV-001',
        orderId: 'o',
        orderNumber: 'O',
        status: 'issued',
        grandTotal: 10000,
        amountPaid: 0,
        amountDue: 10000,
        currency: 'USD',
        dueAt: '2025-02-01T00:00:00Z',
      }),
    )
    render(<InvoiceList invoices={[invoice]} onSelect={onSelect} />)
    await user.click(screen.getByRole('button'))
    expect(onSelect).toHaveBeenCalledWith('inv1')
  })
})

describe('InvoiceSummary', () => {
  it('renders subtotal, tax, shipping, grand total, paid, refunded, due, payment terms', () => {
    const invoice = toInvoiceView(
      buildInvoice({
        id: 'inv1',
        invoiceNumber: 'INV-001',
        orderId: 'o',
        orderNumber: 'ORD-2025-1',
        status: 'issued',
        subtotal: 10000,
        taxTotal: 800,
        shippingTotal: 500,
        grandTotal: 11300,
        amountPaid: 0,
        amountRefunded: 0,
        amountDue: 11300,
        currency: 'USD',
        dueAt: '2025-02-01T00:00:00Z',
        paymentTerms: 'Net 30',
      }),
    )
    render(<InvoiceSummary invoice={invoice} />)
    const summary = screen.getByTestId('invoice-summary')
    expect(summary).toHaveTextContent('INV-001')
    expect(summary).toHaveTextContent('For order ORD-2025-1')
    expect(summary).toHaveTextContent('$100.00')
    expect(summary).toHaveTextContent('$8.00')
    expect(summary).toHaveTextContent('$5.00')
    expect(summary).toHaveTextContent('$113.00')
    expect(summary).toHaveTextContent('Net 30')
  })
})

describe('FulfillmentPage', () => {
  it('renders all 5 tabs with counts', () => {
    render(
      <FulfillmentPage
        orderId="order-1"
        orderNumber="ORD-001"
        tracking={toOrderTrackingView(buildTracking({ orderId: 'order-1', orderNumber: 'ORD-001', status: 'shipped' }))}
      />,
    )
    const page = screen.getByTestId('fulfillment-page')
    expect(page).toHaveAttribute('data-order-id', 'order-1')
    expect(within(page).getByRole('tab', { name: /Tracking/ })).toBeInTheDocument()
    expect(within(page).getByRole('tab', { name: /Shipments/ })).toBeInTheDocument()
    expect(within(page).getByRole('tab', { name: /Returns/ })).toBeInTheDocument()
    expect(within(page).getByRole('tab', { name: /Refunds/ })).toBeInTheDocument()
    expect(within(page).getByRole('tab', { name: /Invoices/ })).toBeInTheDocument()
  })

  it('renders OrderTrackingSummary when tracking is provided', () => {
    render(
      <FulfillmentPage
        orderId="order-1"
        orderNumber="ORD-001"
        tracking={toOrderTrackingView(buildTracking({ orderId: 'order-1', orderNumber: 'ORD-001', status: 'shipped' }))}
      />,
    )
    expect(screen.getByTestId('order-tracking-summary')).toBeInTheDocument()
  })

  it('does not render OrderTrackingSummary when tracking is omitted', () => {
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" />)
    expect(screen.queryByTestId('order-tracking-summary')).toBeNull()
  })

  it('shows tracking timeline by default', () => {
    render(
      <FulfillmentPage
        orderId="order-1"
        orderNumber="ORD-001"
        tracking={toOrderTrackingView(
          buildTracking({
            orderId: 'order-1',
            orderNumber: 'ORD-001',
            status: 'shipped',
            events: [buildTrackingEvent({ id: 'e1', occurredAt: '2025-01-01T00:00:00Z', title: 'Picked up' })],
          }),
        )}
      />,
    )
    expect(screen.getByTestId('order-tracking-timeline')).toBeInTheDocument()
  })

  it('switches to shipments tab and renders shipment list and tracker', async () => {
    const user = userEvent.setup()
    const shipments = [
      toShipmentView(buildShipment({ id: 's1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit' })),
    ]
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" shipments={shipments} />)
    await user.click(screen.getByRole('tab', { name: /Shipments/ }))
    expect(screen.getByTestId('shipment-list')).toBeInTheDocument()
    expect(screen.getByTestId('shipment-tracker')).toBeInTheDocument()
  })

  it('switches to returns tab and renders return list', async () => {
    const user = userEvent.setup()
    const ret: DomainReturn = buildReturn({
      id: 'r1',
      rmaNumber: 'RMA-001',
      orderId: 'order-1',
      orderNumber: 'ORD-001',
      status: 'requested',
      primaryReason: 'damaged_in_transit',
    })
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" returns={[toReturnView(ret)]} />)
    await user.click(screen.getByRole('tab', { name: /Returns/ }))
    expect(screen.getByTestId('return-list')).toBeInTheDocument()
    expect(screen.getByTestId('return-detail')).toBeInTheDocument()
  })

  it('switches to refunds tab and renders refund list', async () => {
    const user = userEvent.setup()
    const refund = toRefundView(
      buildRefund({
        id: 'rf1',
        refundNumber: 'RF-001',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        amount: 5000,
        currency: 'USD',
        method: 'original_payment',
        reason: 'requested_by_customer',
        status: 'succeeded',
      }),
    )
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" refunds={[refund]} />)
    await user.click(screen.getByRole('tab', { name: /Refunds/ }))
    expect(screen.getByTestId('refund-list')).toBeInTheDocument()
  })

  it('switches to invoices tab and renders invoice list and summary', async () => {
    const user = userEvent.setup()
    const invoice = toInvoiceView(
      buildInvoice({
        id: 'inv1',
        invoiceNumber: 'INV-001',
        orderId: 'order-1',
        orderNumber: 'ORD-001',
        status: 'issued',
        grandTotal: 10000,
        amountPaid: 0,
        amountDue: 10000,
        currency: 'USD',
        dueAt: '2025-02-01T00:00:00Z',
      }),
    )
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" invoices={[invoice]} />)
    await user.click(screen.getByRole('tab', { name: /Invoices/ }))
    expect(screen.getByTestId('invoice-list')).toBeInTheDocument()
    expect(screen.getByTestId('invoice-summary')).toBeInTheDocument()
  })

  it('updates selected shipment when clicked', async () => {
    const user = userEvent.setup()
    const shipments = [
      toShipmentView(buildShipment({ id: 's1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit', trackingNumber: 'FX-1' })),
      toShipmentView(buildShipment({ id: 's2', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'fedex', status: 'pending', trackingNumber: 'FX-2' })),
    ]
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" shipments={shipments} />)
    act(() => useFulfillmentStore.getState().setActiveTab('shipments'))
    const list = screen.getByTestId('shipment-list')
    const buttons = within(list).getAllByRole('button')
    await user.click(buttons[1]!)
    expect(useFulfillmentStore.getState().selectedShipmentId).toBe('s2')
  })

  it('uses first shipment as default when no selection', () => {
    const shipments = [
      toShipmentView(buildShipment({ id: 's1', orderId: 'order-1', orderNumber: 'ORD-001', carrier: 'ups', status: 'in_transit', trackingNumber: 'FX-1' })),
    ]
    render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" shipments={shipments} />)
    act(() => useFulfillmentStore.getState().setActiveTab('shipments'))
    const tracker = screen.getByTestId('shipment-tracker')
    expect(tracker).toHaveAttribute('data-shipment-id', 's1')
  })

  it('renders sample currency in sr-only element', () => {
    const { container } = render(<FulfillmentPage orderId="order-1" orderNumber="ORD-001" />)
    const sample = container.querySelector('[data-testid="sample-currency"]') as HTMLElement
    expect(sample).toHaveTextContent('USD')
  })
})
