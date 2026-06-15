import { describe, it, expect, vi, beforeEach } from 'vitest'
import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import { PaymentButton } from './payment-button'
import { usePaymentStore } from './payment-store'
import type { PaymentMethodOption } from './payment-types'

const STRIPE_METHOD: PaymentMethodOption = {
  id: 'pm_stripe_card_visa',
  provider: 'stripe',
  kind: 'card',
  label: 'Credit Card',
  description: 'Visa',
  iconKey: 'card',
  feePercent: 2.9,
  feeFixed: 0.3,
  feeCurrency: 'USD',
  supportsRefunds: true,
  supportsPartialRefunds: true,
  minAmount: 1,
  maxAmount: 999_999,
  availableCountries: ['US'],
  enabled: true,
}

describe('PaymentButton', () => {
  beforeEach(() => {
    usePaymentStore.setState({
      form: { ...usePaymentStore.getState().form, acceptTerms: true },
    })
    vi.restoreAllMocks()
  })

  it('renders with formatted amount', () => {
    render(<PaymentButton method={STRIPE_METHOD} amount={10.5} currency="USD" orderId="ord_1" orderNumber="ORD-001" />)
    expect(screen.getByTestId('payment-button')).toBeInTheDocument()
    expect(screen.getByTestId('payment-button').textContent).toContain('$10.50')
  })

  it('uses custom label when provided', () => {
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" label="Pay now" />)
    expect(screen.getByTestId('payment-button').textContent).toContain('Pay now')
  })

  it('blocks submission if terms are not accepted', async () => {
    usePaymentStore.setState({ form: { ...usePaymentStore.getState().form, acceptTerms: false } })
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" />)
    const button = screen.getByTestId('payment-button')
    fireEvent.click(button)
    await waitFor(() => {
      expect(usePaymentStore.getState().error?.code).toBe('terms_not_accepted')
    })
  })

  it('handles successful payment', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ intent: { id: 'pi_1', status: 'succeeded' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const onSuccess = vi.fn()
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" onSuccess={onSuccess} />)
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(onSuccess).toHaveBeenCalledWith('pi_1')
    })
    expect(usePaymentStore.getState().step).toBe('succeeded')
  })

  it('handles payment failure', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 402,
      json: async () => ({ error: { code: 'card_declined', message: 'Declined' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const onFailure = vi.fn()
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" onFailure={onFailure} />)
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(onFailure).toHaveBeenCalledWith('card_declined', 'Declined')
    })
    expect(usePaymentStore.getState().step).toBe('failed')
  })

  it('handles network error', async () => {
    const fetchMock = vi.fn().mockRejectedValue(new Error('Network down'))
    vi.stubGlobal('fetch', fetchMock)
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" />)
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(usePaymentStore.getState().error?.code).toBe('network_error')
    })
  })

  it('handles requires_action with redirect', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 201,
      json: async () => ({ intent: { id: 'pi_1', status: 'requires_action', redirectUrl: 'https://stripe.com/3ds' } }),
    })
    vi.stubGlobal('fetch', fetchMock)
    const onRequiresAction = vi.fn()
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" onRequiresAction={onRequiresAction} />)
    fireEvent.click(screen.getByTestId('payment-button'))
    await waitFor(() => {
      expect(onRequiresAction).toHaveBeenCalledWith('pi_1', 'https://stripe.com/3ds')
    })
  })

  it('disables button when disabled prop is true', () => {
    render(<PaymentButton method={STRIPE_METHOD} amount={10} currency="USD" orderId="ord_1" orderNumber="ORD-001" disabled />)
    const button = screen.getByTestId('payment-button') as HTMLButtonElement
    expect(button.disabled).toBe(true)
  })
})
