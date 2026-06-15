import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import type { Currency, PaymentProvider, PaymentStatus } from '@/lib/payments/payment-types'
import type { PaymentErrorView, PaymentFormState, PaymentMethodOption, PaymentStep, PaymentProcessingView, RefundRequestFormState, RefundView } from './payment-types'

export interface ClientPaymentIntent {
  id: string
  provider: PaymentProvider
  status: PaymentStatus
  amount: { amount: number; currency: Currency }
  redirectUrl?: string
  lastError?: PaymentErrorView
  createdAt: string
  updatedAt: string
}

export interface ClientPaymentState {
  step: PaymentStep
  form: PaymentFormState
  refundForm: RefundRequestFormState
  availableMethods: PaymentMethodOption[]
  selectedMethodId: string | null
  processing: PaymentProcessingView | null
  error: PaymentErrorView | null
  intents: Record<string, ClientPaymentIntent>
  refunds: Record<string, RefundView>
  history: { id: string; paymentIntentId: string; status: PaymentStatus; updatedAt: string }[]
  setStep: (step: PaymentStep) => void
  setSelectedMethod: (id: string | null) => void
  setMethods: (methods: PaymentMethodOption[]) => void
  updateForm: (patch: Partial<PaymentFormState>) => void
  updateRefundForm: (patch: Partial<RefundRequestFormState>) => void
  setProcessing: (view: PaymentProcessingView | null) => void
  setError: (error: PaymentErrorView | null) => void
  recordIntent: (intent: ClientPaymentIntent) => void
  updateIntent: (id: string, patch: Partial<ClientPaymentIntent>) => void
  recordRefund: (refund: RefundView) => void
  appendHistory: (entry: { id: string; paymentIntentId: string; status: PaymentStatus }) => void
  reset: () => void
}

const initialForm: PaymentFormState = {
  selectedMethodId: null,
  selectedProvider: null,
  saveMethod: false,
  acceptTerms: false,
  notes: '',
  billingAddressSameAsShipping: true,
}

const initialRefundForm: RefundRequestFormState = {
  amountInput: '',
  reason: '',
  description: '',
  confirmAcknowledged: false,
  errors: {},
}

export const usePaymentStore = create<ClientPaymentState>()(
  persist(
    (set) => ({
      step: 'select-method',
      form: initialForm,
      refundForm: initialRefundForm,
      availableMethods: [],
      selectedMethodId: null,
      processing: null,
      error: null,
      intents: {},
      refunds: {},
      history: [],
      setStep: (step) => set({ step }),
      setSelectedMethod: (id) => set((state) => {
        const method = state.availableMethods.find((m) => m.id === id)
        return {
          selectedMethodId: id,
          form: { ...state.form, selectedMethodId: id, selectedProvider: method?.provider ?? null },
        }
      }),
      setMethods: (methods) => set((state) => ({
        availableMethods: methods,
        ...(state.selectedMethodId === null && methods[0] ? {
          selectedMethodId: methods[0].id,
          form: { ...state.form, selectedMethodId: methods[0].id, selectedProvider: methods[0].provider },
        } : {}),
      })),
      updateForm: (patch) => set((state) => ({ form: { ...state.form, ...patch } })),
      updateRefundForm: (patch) => set((state) => ({ refundForm: { ...state.refundForm, ...patch } })),
      setProcessing: (view) => set({ processing: view, ...(view?.status === 'failed' ? { error: { code: 'processing_failed', message: view.message, retriable: view.showRetry, fieldErrors: {} } } : {}) }),
      setError: (error) => set({ error }),
      recordIntent: (intent) => set((state) => ({ intents: { ...state.intents, [intent.id]: intent }, history: [{ id: intent.id, paymentIntentId: intent.id, status: intent.status, updatedAt: intent.updatedAt }, ...state.history].slice(0, 50) })),
      updateIntent: (id, patch) => set((state) => {
        const existing = state.intents[id]
        if (!existing) return state
        const updated: ClientPaymentIntent = { ...existing, ...patch, updatedAt: new Date().toISOString() }
        return { intents: { ...state.intents, [id]: updated }, history: [{ id, paymentIntentId: id, status: updated.status, updatedAt: updated.updatedAt }, ...state.history].slice(0, 50) }
      }),
      recordRefund: (refund) => set((state) => ({ refunds: { ...state.refunds, [refund.id]: refund } })),
      appendHistory: (entry) => set((state) => ({ history: [{ ...entry, updatedAt: new Date().toISOString() }, ...state.history].slice(0, 50) })),
      reset: () => set({ step: 'select-method', form: initialForm, processing: null, error: null, selectedMethodId: null }),
    }),
    {
      name: 'meridian.payment.v1',
      storage: createJSONStorage(() => (typeof window !== 'undefined' ? window.localStorage : noopStorage())),
      partialize: (state) => ({ intents: state.intents, refunds: state.refunds, history: state.history, availableMethods: state.availableMethods, refundForm: state.refundForm }),
    },
  ),
)

function noopStorage(): Storage {
  return {
    length: 0,
    clear: () => undefined,
    getItem: () => null,
    key: () => null,
    removeItem: () => undefined,
    setItem: () => undefined,
  }
}
