import type { Currency, PaymentMethodKind, PaymentProvider, PaymentStatus, Refund } from '@/lib/payments/payment-types'

export interface PaymentMethodOption {
  id: string
  provider: PaymentProvider
  kind: PaymentMethodKind
  label: string
  description: string
  iconKey: string
  feePercent: number
  feeFixed: number
  feeCurrency: Currency
  supportsRefunds: boolean
  supportsPartialRefunds: boolean
  minAmount: number
  maxAmount: number
  availableCountries: readonly string[]
  enabled: boolean
  badge?: 'recommended' | 'fastest' | 'lowest_fee' | 'new'
}

export interface PaymentMethodGroup {
  provider: PaymentProvider
  providerLabel: string
  methods: PaymentMethodOption[]
}

export interface PaymentFormState {
  selectedMethodId: string | null
  selectedProvider: PaymentProvider | null
  saveMethod: boolean
  acceptTerms: boolean
  notes: string
  billingAddressSameAsShipping: boolean
}

export interface PaymentErrorView {
  code: string
  message: string
  retriable: boolean
  fieldErrors: Record<string, string>
}

export interface PaymentProcessingView {
  status: PaymentStatus
  message: string
  showRetry: boolean
  showCancel: boolean
  redirectUrl: string | null
  requiresAction: boolean
}

export interface RefundView {
  id: string
  paymentIntentId: string
  amount: number
  currency: Currency
  reason: Refund['reason']
  status: Refund['status']
  createdAt: string
  settledAt?: string
}

export interface RefundRequestFormState {
  amountInput: string
  reason: Refund['reason'] | ''
  description: string
  confirmAcknowledged: boolean
  errors: Record<string, string>
}

export type PaymentStep = 'select-method' | 'enter-details' | 'processing' | 'succeeded' | 'failed' | 'expired' | 'cancelled'

export interface PaymentStepConfig {
  id: PaymentStep
  label: string
  description: string
  isFinal: boolean
  isFailure: boolean
}

export const PAYMENT_STEP_CONFIG: Record<PaymentStep, PaymentStepConfig> = {
  'select-method': { id: 'select-method', label: 'Method', description: 'Choose how you would like to pay', isFinal: false, isFailure: false },
  'enter-details': { id: 'enter-details', label: 'Details', description: 'Enter payment details', isFinal: false, isFailure: false },
  processing: { id: 'processing', label: 'Processing', description: 'Your payment is being processed', isFinal: false, isFailure: false },
  succeeded: { id: 'succeeded', label: 'Succeeded', description: 'Payment completed successfully', isFinal: true, isFailure: false },
  failed: { id: 'failed', label: 'Failed', description: 'Payment could not be completed', isFinal: true, isFailure: true },
  expired: { id: 'expired', label: 'Expired', description: 'The payment session has expired', isFinal: true, isFailure: true },
  cancelled: { id: 'cancelled', label: 'Cancelled', description: 'The payment was cancelled', isFinal: true, isFailure: true },
}
