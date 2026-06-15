export type Currency = 'USD' | 'EUR' | 'GBP' | 'JPY' | 'CAD' | 'AUD' | 'CHF' | 'CNY' | 'INR' | 'BRL' | 'MXN' | 'SGD' | 'HKD' | 'KRW' | 'NZD'
export type TransactionStatus = 'pending' | 'authorized' | 'captured' | 'settled' | 'refunded' | 'partially_refunded' | 'voided' | 'failed' | 'disputed' | 'chargeback'
export type TransactionType = 'sale' | 'refund' | 'chargeback' | 'adjustment' | 'fee' | 'payout' | 'disbursement' | 'tax' | 'shipping' | 'discount'
export type PaymentMethodType = 'card' | 'bank_transfer' | 'paypal' | 'apple_pay' | 'google_pay' | 'klarna' | 'afterpay' | 'crypto' | 'gift_card' | 'store_credit' | 'cash' | 'check' | 'wire'
export type CardBrand = 'visa' | 'mastercard' | 'amex' | 'discover' | 'diners' | 'jcb' | 'unionpay' | 'maestro'
export type InvoiceStatus = 'draft' | 'open' | 'paid' | 'partially_paid' | 'overdue' | 'void' | 'uncollectible' | 'written_off'
export type PayoutStatus = 'pending' | 'in_transit' | 'paid' | 'failed' | 'returned' | 'cancelled'
export type TaxType = 'vat' | 'gst' | 'sales_tax' | 'service_tax' | 'excise' | 'customs' | 'import_duty' | 'none' | 'reverse_charge' | 'exempt'

export interface Money {
  amount: number
  currency: Currency
  amountInBaseCurrency: number
  exchangeRate: number
}

export interface PaymentMethodDetails {
  type: PaymentMethodType
  brand?: CardBrand
  last4?: string
  expiryMonth?: number
  expiryYear?: number
  holderName?: string
  bankName?: string
  accountLast4?: string
  walletProvider?: string
}

export interface Transaction {
  id: string
  transactionNumber: string
  type: TransactionType
  status: TransactionStatus
  amount: Money
  fee: Money
  net: Money
  orderId?: string
  customerId: string
  paymentMethod: PaymentMethodDetails
  processor: 'stripe' | 'paypal' | 'adyen' | 'braintree' | 'square' | 'authorize_net' | 'manual'
  processorTransactionId?: string
  description: string
  metadata: Record<string, string>
  capturedAt?: string
  settledAt?: string
  refundedAt?: string
  failureReason?: string
  riskScore: number
  ipAddress?: string
  createdAt: string
  updatedAt: string
}

export interface InvoiceLine {
  id: string
  description: string
  quantity: number
  unitPrice: Money
  amount: Money
  taxRate: number
  taxAmount: Money
  discount: Money
  total: Money
  productId?: string
  skuId?: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  status: InvoiceStatus
  customerId: string
  customerName: string
  customerEmail: string
  billingAddress: { street1: string; city: string; region: string; postalCode: string; countryCode: string; countryName: string }
  lines: InvoiceLine[]
  subtotal: Money
  taxTotal: Money
  shippingTotal: Money
  discountTotal: Money
  grandTotal: Money
  amountPaid: Money
  amountDue: Money
  issueDate: string
  dueDate: string
  paidAt?: string
  voidedAt?: string
  notes: string
  terms: string
  poNumber?: string
  createdAt: string
  updatedAt: string
}

export interface Payout {
  id: string
  payoutNumber: string
  status: PayoutStatus
  amount: Money
  fee: Money
  net: Money
  bankAccount: { bankName: string; accountLast4: string; routingNumber: string; accountHolderName: string; accountType: 'checking' | 'savings' }
  method: 'ach' | 'wire' | 'sepa' | 'instant' | 'check'
  periodStart: string
  periodEnd: string
  transactionIds: string[]
  arrivalDate: string
  failureReason?: string
  createdAt: string
  updatedAt: string
}

export interface TaxRate {
  id: string
  code: string
  name: string
  type: TaxType
  rate: number
  countryCode: string
  region?: string
  postalCodePattern?: string
  description: string
  isActive: boolean
  isInclusive: boolean
  createdAt: string
  updatedAt: string
}

export interface Refund {
  id: string
  refundNumber: string
  transactionId: string
  amount: Money
  reason: 'customer_request' | 'duplicate' | 'fraudulent' | 'service_issue' | 'chargeback' | 'other'
  status: 'pending' | 'succeeded' | 'failed' | 'cancelled'
  requestedBy: string
  processedBy?: string
  notes: string
  processedAt?: string
  failureReason?: string
  createdAt: string
  updatedAt: string
}

export interface LedgerEntry {
  id: string
  accountCode: string
  accountName: string
  accountType: 'asset' | 'liability' | 'equity' | 'revenue' | 'expense' | 'cogs'
  debit: Money
  credit: Money
  transactionId: string
  description: string
  postedAt: string
  period: string
  createdAt: string
}

export interface FinanceStats {
  totalTransactions: number
  byTransactionStatus: Record<TransactionStatus, number>
  byTransactionType: Record<TransactionType, number>
  byPaymentMethod: Record<PaymentMethodType, number>
  totalRevenue: number
  totalRefunds: number
  totalFees: number
  netRevenue: number
  averageTransactionValue: number
  successRate: number
  totalInvoices: number
  byInvoiceStatus: Record<InvoiceStatus, number>
  invoiceTotalOutstanding: number
  invoiceTotalOverdue: number
  totalPayouts: number
  byPayoutStatus: Record<PayoutStatus, number>
  payoutTotalPending: number
  payoutTotalPaid: number
  totalTaxRates: number
  activeTaxRates: number
  refundCount: number
  totalLedgerEntries: number
}

export interface CreateTransactionInput {
  type: TransactionType
  amount: Money
  customerId: string
  paymentMethod: PaymentMethodDetails
  processor: Transaction['processor']
  description: string
  orderId?: string
  metadata?: Record<string, string>
}

export interface CreateInvoiceInput {
  customerId: string
  customerName: string
  customerEmail: string
  billingAddress: Invoice['billingAddress']
  lines: Omit<InvoiceLine, 'id' | 'amount' | 'taxAmount' | 'discount' | 'total'>[]
  issueDate: string
  dueDate: string
  notes: string
  terms: string
  poNumber?: string
}

export interface CreatePayoutInput {
  amount: Money
  bankAccount: Payout['bankAccount']
  method: Payout['method']
  periodStart: string
  periodEnd: string
  transactionIds: string[]
  arrivalDate: string
}

export interface CreateTaxRateInput {
  code: string
  name: string
  type: TaxType
  rate: number
  countryCode: string
  region?: string
  postalCodePattern?: string
  description: string
  isActive: boolean
  isInclusive: boolean
}

export interface UpdateTaxRateInput {
  name?: string
  type?: TaxType
  rate?: number
  countryCode?: string
  region?: string
  postalCodePattern?: string
  description?: string
  isActive?: boolean
  isInclusive?: boolean
}

export interface FinanceStore {
  transactions: Map<string, Transaction>
  invoices: Map<string, Invoice>
  payouts: Map<string, Payout>
  taxRates: Map<string, TaxRate>
  refunds: Map<string, Refund>
  ledger: Map<string, LedgerEntry>
  transactionSequence: number
  invoiceSequence: number
  payoutSequence: number
  refundSequence: number
  ledgerSequence: number
  events: FinanceEvent[]
}

export interface FinanceEvent {
  id: string
  type: string
  occurredAt: string
  data: Record<string, string | number | boolean | null>
}
