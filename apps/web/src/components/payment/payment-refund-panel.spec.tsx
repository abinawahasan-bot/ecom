import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PaymentRefundPanel, PaymentRefundList } from './payment-refund-panel'
import { usePaymentStore } from './payment-store'
import type { Refund } from '@/lib/payments/payment-types'

describe('PaymentRefundPanel', () => {
  beforeEach(() => {
    usePaymentStore.setState({
      refundForm: { amountInput: '', reason: '', description: '', confirmAcknowledged: false, errors: {} },
    })
  })

  it('renders form', () => {
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} />)
    expect(screen.getByTestId('payment-refund-panel')).toBeInTheDocument()
    expect(screen.getByTestId('refund-amount-input')).toBeInTheDocument()
    expect(screen.getByTestId('refund-reason-select')).toBeInTheDocument()
    expect(screen.getByTestId('refund-submit')).toBeInTheDocument()
  })

  it('shows validation errors on empty submit', async () => {
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} />)
    fireEvent.click(screen.getByTestId('refund-submit'))
    await waitFor(() => {
      expect(screen.getByText('Enter a positive amount')).toBeInTheDocument()
      expect(screen.getAllByText('Select a reason').length).toBeGreaterThan(0)
      expect(screen.getByText('You must confirm')).toBeInTheDocument()
    })
  })

  it('rejects amount exceeding remaining', async () => {
    usePaymentStore.setState({
      refundForm: { amountInput: '9999', reason: 'duplicate', description: '', confirmAcknowledged: true, errors: {} },
    })
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} />)
    fireEvent.click(screen.getByTestId('refund-submit'))
    await waitFor(() => {
      expect(screen.getByText(/Maximum refundable is/)).toBeInTheDocument()
    })
  })

  it('submits a valid refund', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: true })
    usePaymentStore.setState({
      refundForm: { amountInput: '500', reason: 'duplicate', description: 'test', confirmAcknowledged: true, errors: {} },
    })
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} onSubmit={onSubmit} />)
    fireEvent.click(screen.getByTestId('refund-submit'))
    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({ amount: 500, reason: 'duplicate', description: 'test' })
    })
  })

  it('shows error from onSubmit', async () => {
    const onSubmit = vi.fn().mockResolvedValue({ ok: false, error: 'Refund failed' })
    usePaymentStore.setState({
      refundForm: { amountInput: '500', reason: 'duplicate', description: '', confirmAcknowledged: true, errors: {} },
    })
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} onSubmit={onSubmit} />)
    fireEvent.click(screen.getByTestId('refund-submit'))
    await waitFor(() => {
      expect(screen.getByTestId('refund-submit-error').textContent).toContain('Refund failed')
    })
  })

  it('disables form when no remaining balance', () => {
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={1000} />)
    expect((screen.getByTestId('refund-amount-input') as HTMLInputElement).disabled).toBe(true)
    expect((screen.getByTestId('refund-submit') as HTMLButtonElement).disabled).toBe(true)
  })

  it('renders as admin', () => {
    render(<PaymentRefundPanel paymentIntentId="pi_1" paymentAmount={1000} currency="USD" totalRefunded={0} isAdmin />)
    expect(screen.getByText(/I confirm this refund is authorized/)).toBeInTheDocument()
  })
})

describe('PaymentRefundList', () => {
  it('renders empty state', () => {
    render(<PaymentRefundList refunds={[]} currency="USD" />)
    expect(screen.getByTestId('payment-refund-list-empty')).toBeInTheDocument()
  })

  it('renders list of refunds', () => {
    const refunds: Refund[] = [
      { id: 're_1', provider: 'stripe', providerRefundId: 're_1', paymentIntentId: 'pi_1', amount: { amount: 500, currency: 'USD' }, reason: 'requested_by_customer', status: 'succeeded', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
      { id: 're_2', provider: 'stripe', providerRefundId: 're_2', paymentIntentId: 'pi_1', amount: { amount: 200, currency: 'USD' }, reason: 'fraudulent', status: 'failed', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ]
    render(<PaymentRefundList refunds={refunds} currency="USD" />)
    expect(screen.getByTestId('refund-item-re_1')).toBeInTheDocument()
    expect(screen.getByTestId('refund-item-re_2')).toBeInTheDocument()
  })
})

import { vi } from 'vitest'
