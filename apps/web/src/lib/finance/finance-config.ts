import type { CardBrand, Currency, InvoiceStatus, PayoutStatus, PaymentMethodType, TaxType, Transaction, TransactionStatus, TransactionType } from './finance-types'

type Processor = Transaction['processor']

export const FINANCE_CONFIG = {
  currencies: ['USD', 'EUR', 'GBP', 'JPY', 'CAD', 'AUD', 'CHF', 'CNY', 'INR', 'BRL', 'MXN', 'SGD', 'HKD', 'KRW', 'NZD'] as Currency[],
  baseCurrency: 'USD' as Currency,
  transactionStatuses: ['pending', 'authorized', 'captured', 'settled', 'refunded', 'partially_refunded', 'voided', 'failed', 'disputed', 'chargeback'] as TransactionStatus[],
  transactionTypes: ['sale', 'refund', 'chargeback', 'adjustment', 'fee', 'payout', 'disbursement', 'tax', 'shipping', 'discount'] as TransactionType[],
  cardBrands: ['visa', 'mastercard', 'amex', 'discover', 'diners', 'jcb', 'unionpay', 'maestro'] as CardBrand[],
  paymentMethods: ['card', 'bank_transfer', 'paypal', 'apple_pay', 'google_pay', 'klarna', 'afterpay', 'crypto', 'gift_card', 'store_credit', 'cash', 'check', 'wire'] as PaymentMethodType[],
  processors: ['stripe', 'paypal', 'adyen', 'braintree', 'square', 'authorize_net', 'manual'] as Processor[],
  invoiceStatuses: ['draft', 'open', 'paid', 'partially_paid', 'overdue', 'void', 'uncollectible', 'written_off'] as InvoiceStatus[],
  payoutStatuses: ['pending', 'in_transit', 'paid', 'failed', 'returned', 'cancelled'] as PayoutStatus[],
  taxTypes: ['vat', 'gst', 'sales_tax', 'service_tax', 'excise', 'customs', 'import_duty', 'none', 'reverse_charge', 'exempt'] as TaxType[],
  maxDescriptionLength: 2000,
  maxNotesLength: 5000,
  maxMetadataFields: 50,
  maxInvoiceLines: 100,
  defaultPaymentTermsDays: 30,
  maxRiskScore: 100,
  minRiskScore: 0,
  maxTaxRate: 100,
  minTaxRate: 0,
  maxPayoutAmount: 10_000_000,
}

export type FinanceConfig = typeof FINANCE_CONFIG
