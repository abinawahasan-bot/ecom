import { describe, it, expect, beforeEach, vi } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PaymentPage } from './payment-page'
import { usePaymentStore } from './payment-store'
import type { Refund } from '@/lib/payments/payment-types'

describe('PaymentPage', () => {
  beforeEach(() => {
    usePaymentStore.setState({
      step: 'select-method',
      form: { ...usePaymentStore.getState().form, acceptTerms: true },
      availableMethods: [],
      selectedMethodId: null,
      processing: null,
      error: null,
      intents: {},
      refunds: {},
      history: [],
    })
    vi.restoreAllMocks()
  })

  it('renders order info and method selector', () => {
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    expect(screen.getByTestId('payment-page')).toBeInTheDocument()
    expect(screen.getByTestId('payment-method-selector')).toBeInTheDocument()
    expect(screen.getByText('Order ORD-001')).toBeInTheDocument()
  })

  it('populates available methods on mount', async () => {
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    await waitFor(() => {
      expect(usePaymentStore.getState().availableMethods.length).toBeGreaterThan(0)
    })
  })

  it('handles empty initial state gracefully', () => {
    usePaymentStore.setState({ availableMethods: [], selectedMethodId: null })
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    expect(screen.getByTestId('payment-page')).toBeInTheDocument()
  })

  it('shows pay button after method is selected', async () => {
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    await waitFor(() => {
      expect(screen.getByTestId('payment-button')).toBeInTheDocument()
    })
  })

  it('renders refund panel when showRefundPanel is true', () => {
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" showRefundPanel />)
    expect(screen.getByTestId('payment-refund-section')).toBeInTheDocument()
  })

  it('omits refund section when showRefundPanel is false', () => {
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    expect(screen.queryByTestId('payment-refund-section')).toBeNull()
  })

  it('renders refund list when refunds provided', () => {
    const refunds: Refund[] = [
      { id: 're_1', provider: 'stripe', providerRefundId: 're_1', paymentIntentId: 'pi_1', amount: { amount: 500, currency: 'USD' }, reason: 'requested_by_customer', status: 'succeeded', metadata: { orderId: 'ord_1', orderNumber: 'ORD-001' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() },
    ]
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" showRefundPanel refunds={refunds} totalRefunded={500} />)
    expect(screen.getByTestId('refund-item-re_1')).toBeInTheDocument()
  })

  it('shows final state for succeeded', () => {
    usePaymentStore.setState({ step: 'succeeded' })
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    expect(screen.getByTestId('payment-status')).toBeInTheDocument()
  })

  it('shows final state for failed with retry', () => {
    usePaymentStore.setState({ step: 'failed', error: { code: 'card_declined', message: 'No', retriable: true, fieldErrors: {} } })
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    expect(screen.getByTestId('payment-status-retry')).toBeInTheDocument()
  })

  it('resets to select-method on retry', async () => {
    usePaymentStore.setState({ step: 'failed', error: { code: 'card_declined', message: 'No', retriable: true, fieldErrors: {} } })
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" />)
    fireEvent.click(screen.getByTestId('payment-status-retry'))
    await waitFor(() => {
      expect(usePaymentStore.getState().step).toBe('select-method')
    })
  })

  it('handles successful payment via API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ intent: { id: 'pi_1', status: 'succeeded' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const onSuccess = vi.fn()
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" onSuccess={onSuccess} />)
    await waitFor(() => screen.getByTestId('payment-button'))
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('pi_1')
    })
  })

  it('handles failed payment via API', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 402,
      json: async () => ({ error: { code: 'card_declined', message: 'No' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const onFailure = vi.fn()
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" onFailure={onFailure} />)
    await waitFor(() => screen.getByTestId('payment-button'))
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(onFailure).toHaveBeenCalledWith('card_declined', 'No')
    })
  })

  it('submits refund from panel', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ ok: true }),
    })
    vi.stubGlobal('fetch', fetchMock)
    usePaymentStore.setState({ intents: { pi_1: { id: 'pi_1', provider: 'stripe', status: 'succeeded', amount: { amount: 1000, currency: 'USD' }, createdAt: new Date().toISOString(), updatedAt: new Date().toISOString() } } })
    usePaymentStore.setState({ selectedMethodId: 'pm_stripe_card_visa' })
    usePaymentStore.setState({ refundForm: { amountInput: '500', reason: 'duplicate', description: '', confirmAcknowledged: true, errors: {} } })
    render(<PaymentPage orderId="ord_1" orderNumber="ORD-001" amount={1000} currency="USD" showRefundPanel />)
    fireEvent.click(screen.getByTestId('refund-submit'))
    await waitFor(() => {
      expect(fetchMock).toHaveBeenCalled()
    })
  })
})
