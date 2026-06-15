import type { Currency, PaymentAmount, PaymentError, PaymentMethodKind, PaymentStatus } from './payment-types'

export type MidtransTransactionStatus =
  | 'capture'
  | 'settlement'
  | 'pending'
  | 'authorize'
  | 'deny'
  | 'cancel'
  | 'failure'
  | 'expire'
  | 'refund'
  | 'partial_refund'
  | 'chargeback'
  | 'partial_chargeback'

export type MidtransFraudStatus = 'accept' | 'deny' | 'challenge'

export type MidtransPaymentType =
  | 'credit_card'
  | 'bca_va'
  | 'bni_va'
  | 'bri_va'
  | 'mandiri_va'
  | 'permata_va'
  | 'echannel'
  | 'gopay'
  | 'shopeepay'
  | 'qris'
  | 'indomaret'
  | 'alfamart'
  | 'akulaku'
  | 'kredivo'
  | 'cimb_clicks'
  | 'bca_klikbca'
  | 'bca_klikpay'
  | 'bri_epay'
  | 'telkomsel_cash'
  | 'xl_tunai'
  | 'indosat_dompetku'
  | 'mandiri_clickpay'
  | 'klikbcaindomaret'

export interface MidtransAddress {
  first_name?: string
  last_name?: string
  email?: string
  phone?: string
  address?: string
  city?: string
  postal_code?: string
  country_code?: string
}

export interface MidtransCustomerDetails {
  first_name: string
  last_name?: string
  email: string
  phone?: string
  billing_address?: MidtransAddress
  shipping_address?: MidtransAddress
}

export interface MidtransItemDetail {
  id: string
  price: number
  quantity: number
  name: string
  brand?: string
  category?: string
  merchant_name?: string
}

export interface MidtransTransactionDetails {
  order_id: string
  gross_amount: number
  payment_type?: MidtransPaymentType
  transaction_id?: string
}

export interface MidtransCreateTransactionRequest {
  payment_type: MidtransPaymentType
  transaction_details: MidtransTransactionDetails
  customer_details?: MidtransCustomerDetails
  item_details?: MidtransItemDetail[]
  enabled_payments?: MidtransPaymentType[]
  credit_card?: { secure?: boolean; bank?: string; installment?: { required?: boolean; terms?: Record<string, number[]> }; whitelist_bins?: string[] }
  expiry?: { start_time?: string; unit?: 'day' | 'hour' | 'minute'; duration?: number }
  custom_field1?: string
  custom_field2?: string
  custom_field3?: string
  custom_expiry?: { order_time?: string; expiry_duration?: number; unit?: 'day' | 'hour' | 'minute' }
  callbacks?: { finish?: string; error?: string; cancel?: string; pending?: string; unfinish?: string }
}

export interface MidtransSnapTransaction {
  token: string
  redirect_url: string
}

export interface MidtransCoreApiChargeResponse {
  status_code: string
  status_message: string
  transaction_id: string
  order_id: string
  gross_amount: string
  payment_type: string
  transaction_time: string
  transaction_status: MidtransTransactionStatus
  fraud_status?: MidtransFraudStatus
  approval_code?: string
  signature_key?: string
  bank?: string
  va_number?: string
  payment_code?: string
  biller_code?: string
  pdf_url?: string
  finish_redirect_url?: string
  expiry_time?: string
  actions?: Array<{ name: string; method: 'GET' | 'POST'; url: string }>
  currency?: string
  merchant_id?: string
}

export interface MidtransStatusResponse {
  transaction_id: string
  order_id: string
  gross_amount: string
  payment_type: string
  transaction_time: string
  transaction_status: MidtransTransactionStatus
  fraud_status?: MidtransFraudStatus
  approval_code?: string
  signature_key: string
  bank?: string
  va_number?: string
  payment_code?: string
  biller_code?: string
  expiry_time?: string
  finish_redirect_url?: string
  currency?: string
  merchant_id?: string
}

export interface MidtransNotificationPayload {
  transaction_time: string
  transaction_status: MidtransTransactionStatus
  transaction_id: string
  status_message: string
  status_code: string
  signature_key: string
  payment_type: string
  order_id: string
  merchant_id: string
  gross_amount: string
  fraud_status?: MidtransFraudStatus
  approval_code?: string
  currency?: string
  bank?: string
  va_number?: string
  payment_code?: string
  biller_code?: string
  expiry_time?: string
  finish_redirect_url?: string
  custom_field1?: string
  custom_field2?: string
  custom_field3?: string
}

export interface MidtransRefundRequest {
  refund_key?: string
  amount?: number
  reason?: string
}

export interface MidtransRefundResponse {
  status_code: string
  status_message: string
  transaction_id: string
  order_id: string
  payment_type: string
  gross_amount: string
  refund_chargeback_id?: number
  refund_key?: string
  refund_amount?: string
  refund_transaction_id?: string
  reason?: string
}

export function midtransErrorToPaymentError(statusCode: string, statusMessage: string, httpStatus: number = 500): PaymentError {
  return {
    code: statusCode,
    message: statusMessage,
    type: httpStatus >= 500 ? 'api_error' : 'invalid_request_error',
    retriable: httpStatus === 429 || httpStatus >= 500,
    providerCode: statusCode,
  }
}

export function midtransPaymentTypeToInternal(type: MidtransPaymentType): PaymentMethodKind {
  switch (type) {
    case 'credit_card':
      return 'card'
    case 'bca_va':
    case 'bni_va':
    case 'bri_va':
    case 'mandiri_va':
    case 'permata_va':
      return 'virtual_account'
    case 'echannel':
    case 'cimb_clicks':
    case 'bca_klikbca':
    case 'bca_klikpay':
    case 'bri_epay':
    case 'mandiri_clickpay':
    case 'klikbcaindomaret':
      return 'bank_transfer'
    case 'gopay':
    case 'shopeepay':
    case 'telkomsel_cash':
    case 'xl_tunai':
    case 'indosat_dompetku':
      return 'e_wallet'
    case 'qris':
      return 'qris'
    case 'indomaret':
    case 'alfamart':
      return 'convenience_store'
    case 'akulaku':
    case 'kredivo':
      return 'paypal'
    default:
      return 'card'
  }
}

export function internalKindToMidtransPaymentType(kind: PaymentMethodKind): MidtransPaymentType | null {
  switch (kind) {
    case 'card':
      return 'credit_card'
    case 'virtual_account':
      return 'bca_va'
    case 'e_wallet':
      return 'gopay'
    case 'qris':
      return 'qris'
    case 'convenience_store':
      return 'indomaret'
    case 'bank_transfer':
      return 'echannel'
    default:
      return null
  }
}

export function midtransStatusToPaymentStatus(t: MidtransTransactionStatus, f?: MidtransFraudStatus): PaymentStatus {
  if (f === 'deny' || f === 'challenge') return 'failed'
  switch (t) {
    case 'capture':
    case 'settlement':
      return 'succeeded'
    case 'pending':
    case 'authorize':
      return 'processing'
    case 'deny':
    case 'cancel':
    case 'failure':
      return t === 'cancel' ? 'cancelled' : 'failed'
    case 'expire':
      return 'expired'
    case 'refund':
      return 'refunded'
    case 'partial_refund':
      return 'partially_refunded'
    case 'chargeback':
    case 'partial_chargeback':
      return 'failed'
    default:
      return 'failed'
  }
}

export function midtransGrossAmount(amount: number, currency: Currency): number {
  if (currency === 'IDR' || currency === 'JPY') return Math.round(amount)
  return Math.round(amount * 100)
}

export function midtransAmountToInternal(amount: string, currency: Currency): PaymentAmount {
  const parsed = Number.parseFloat(amount)
  if (currency === 'IDR' || currency === 'JPY') {
    return { amount: parsed, currency }
  }
  return { amount: parsed / 100, currency }
}
