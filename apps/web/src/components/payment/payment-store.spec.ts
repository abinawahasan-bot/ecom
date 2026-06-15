import { describe, it, expect, beforeEach } from 'vitest'
import { usePaymentStore } from './payment-store'
import { SAMPLE_PAYMENT_METHODS } from './payment-sample-data'
import type { PaymentMethodOption } from './payment-types'

const SAMPLE_METHODS: PaymentMethodOption[] = SAMPLE_PAYMENT_METHODS.map((m) => ({ ...m, availableCountries: [...m.availableCountries] }))

describe('usePaymentStore', () => {
  beforeEach(() => {
    usePaymentStore.setState({
      step: 'select-method',
      form: {
        selectedMethodId: null,
        selectedProvider: null,
        saveMethod: false,
        acceptTerms: false,
        notes: '',
        billingAddressSameAsShipping: true,
      },
      refundForm: {
        amountInput: '',
        reason: '',
        description: '',
        confirmAcknowledged: false,
        errors: {},
      },
      availableMethods: [],
      selectedMethodId: null,
      processing: null,
      error: null,
      intents: {},
      refunds: {},
      history: [],
    })
  })

  it('starts at select-method step', () => {
    expect(usePaymentStore.getState().step).toBe('select-method')
  })

  it('sets step', () => {
    usePaymentStore.getState().setStep('processing')
    expect(usePaymentStore.getState().step).toBe('processing')
  })

  it('sets methods and auto-selects first', () => {
    usePaymentStore.getState().setMethods(SAMPLE_METHODS)
    const state = usePaymentStore.getState()
    expect(state.availableMethods.length).toBe(SAMPLE_METHODS.length)
    expect(state.selectedMethodId).toBe(SAMPLE_METHODS[0]?.id)
  })

  it('selects a method and updates provider', () => {
    usePaymentStore.getState().setMethods(SAMPLE_METHODS)
    const midtransMethod = SAMPLE_METHODS.find((m) => m.provider === 'midtrans')!
    usePaymentStore.getState().setSelectedMethod(midtransMethod.id)
    expect(usePaymentStore.getState().selectedMethodId).toBe(midtransMethod.id)
    expect(usePaymentStore.getState().form.selectedProvider).toBe('midtrans')
  })

  it('updates form', () => {
    usePaymentStore.getState().updateForm({ acceptTerms: true, notes: 'hi' })
    expect(usePaymentStore.getState().form.acceptTerms).toBe(true)
    expect(usePaymentStore.getState().form.notes).toBe('hi')
  })

  it('updates refund form', () => {
    usePaymentStore.getState().updateRefundForm({ amountInput: '50', reason: 'duplicate', confirmAcknowledged: true })
    expect(usePaymentStore.getState().refundForm.amountInput).toBe('50')
    expect(usePaymentStore.getState().refundForm.confirmAcknowledged).toBe(true)
  })

  it('records intent and appends history', () => {
    usePaymentStore.getState().recordIntent({
      id: 'pi_1',
      provider: 'stripe',
      status: 'succeeded',
      amount: { amount: 1000, currency: 'USD' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    expect(usePaymentStore.getState().intents['pi_1']).toBeDefined()
    expect(usePaymentStore.getState().history.length).toBe(1)
  })

  it('updates intent and appends history', () => {
    usePaymentStore.getState().recordIntent({
      id: 'pi_1',
      provider: 'stripe',
      status: 'processing',
      amount: { amount: 1000, currency: 'USD' },
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    })
    usePaymentStore.getState().updateIntent('pi_1', { status: 'succeeded' })
    expect(usePaymentStore.getState().intents['pi_1']?.status).toBe('succeeded')
    expect(usePaymentStore.getState().history.length).toBe(2)
  })

  it('updateIntent is a noop for unknown id', () => {
    usePaymentStore.getState().updateIntent('unknown', { status: 'succeeded' })
    expect(usePaymentStore.getState().intents['unknown']).toBeUndefined()
  })

  it('records refund', () => {
    usePaymentStore.getState().recordRefund({
      id: 're_1',
      paymentIntentId: 'pi_1',
      amount: 500,
      currency: 'USD',
      reason: 'requested_by_customer',
      status: 'succeeded',
      createdAt: new Date().toISOString(),
    })
    expect(usePaymentStore.getState().refunds['re_1']).toBeDefined()
  })

  it('appends history', () => {
    usePaymentStore.getState().appendHistory({ id: 'h1', paymentIntentId: 'pi_1', status: 'succeeded' })
    expect(usePaymentStore.getState().history.length).toBe(1)
  })

  it('caps history at 50', () => {
    for (let i = 0; i < 60; i++) {
      usePaymentStore.getState().appendHistory({ id: `h${i}`, paymentIntentId: 'pi_1', status: 'succeeded' })
    }
    expect(usePaymentStore.getState().history.length).toBe(50)
  })

  it('resets', () => {
    usePaymentStore.getState().setMethods(SAMPLE_METHODS)
    usePaymentStore.getState().setError({ code: 'x', message: 'y', retriable: false, fieldErrors: {} })
    usePaymentStore.getState().reset()
    expect(usePaymentStore.getState().step).toBe('select-method')
    expect(usePaymentStore.getState().error).toBeNull()
  })

  it('sets processing and records failure error', () => {
    usePaymentStore.getState().setProcessing({ status: 'failed', message: 'oops', showRetry: true, showCancel: false, redirectUrl: null, requiresAction: false })
    expect(usePaymentStore.getState().error?.code).toBe('processing_failed')
  })

  it('sets error', () => {
    usePaymentStore.getState().setError({ code: 'card_declined', message: 'No', retriable: true, fieldErrors: {} })
    expect(usePaymentStore.getState().error?.code).toBe('card_declined')
  })
})
