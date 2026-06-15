import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { PaymentSummaryCard } from './payment-summary'
import type { Refund } from '@/lib/payments/payment-types'

describe('PaymentSummaryCard', () => {
  it('renders basic payment info', () => {
    render(<PaymentSummaryCard orderId="ord_1" orderNumber="ORD-001" paymentIntentId="pi_1" status="pending" amount={1000} currency="USD" refundedAmount={0} provider="stripe" paymentMethodLabel="Card" createdAt={new Date().toISOString()} refunds={[]} />)
    expect(screen.getByTestId('payment-summary')).toBeInTheDocument()
    expect(screen.getByTestId('payment-summary').getAttribute('data-order-id')).toBe('ord_1')
    expect(screen.getByTestId('payment-summary').getAttribute('data-status')).toBe('pending')
  })

  it('shows refunded amount', () => {
    render(<PaymentSummaryCard orderId="ord_1" orderNumber="ORD-001" paymentIntentId="pi_1" status="partially_refunded" amount={1000} currency="USD" refundedAmount={300} provider="stripe" paymentMethodLabel="Card" createdAt={new Date().toISOString()} refunds={[]} />)
    expect(screen.getByText(/300/)).toBeInTheDocument()
  })

  it('shows captured time', () => {
    render(<PaymentSummaryCard orderId="ord_1" orderNumber="ORD-001" paymentIntentId="pi_1" status="paid" amount={1000} currency="USD" refundedAmount={0} provider="stripe" paymentMethodLabel="Card" createdAt={new Date().toISOString()} capturedAt={new Date().toISOString()} refunds={[]} />)
    expect(screen.getByText('Captured')).toBeInTheDocument()
  })

  it('renders refund list', () => {
    const refunds: Refund[] = [
      { id: 're_1', provider: 'stripe', providerRefundId: 're_1', paymentIntentId: 'pi_1', amount: { amount: 500, currency: 'USD' }, reason: 'requested_by_customer', status: 'succeeded', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ]
    render(<PaymentSummaryCard orderId="ord_1" orderNumber="ORD-001" paymentIntentId="pi_1" status="refunded" amount={1000} currency="USD" refundedAmount={1000} provider="stripe" paymentMethodLabel="Card" createdAt={new Date().toISOString()} refunds={refunds} />)
    expect(screen.getByTestId('payment-summary-refund-re_1')).toBeInTheDocument()
  })

  it('hides refunded line when no refunds', () => {
    render(<PaymentSummaryCard orderId="ord_1" orderNumber="ORD-001" paymentIntentId="pi_1" status="paid" amount={1000} currency="USD" refundedAmount={0} provider="stripe" paymentMethodLabel="Card" createdAt={new Date().toISOString()} refunds={[]} />)
    expect(screen.queryByText('Refunded')).toBeNull()
  })
})
