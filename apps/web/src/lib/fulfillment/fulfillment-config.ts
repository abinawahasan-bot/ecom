export interface FulfillmentConfig {
  returnPolicyDays: number
  restockingFeePercent: number
  shippingRefundOnReturn: boolean
  invoiceCurrency: string
  invoiceNumberPrefix: string
  invoicePaymentTermsDays: number
  invoiceTaxIdLabel: string
  carriersEnabled: ReadonlyArray<string>
  autoGenerateInvoiceOnOrder: boolean
  autoGenerateShipmentOnPaid: boolean
  requireReturnInspection: boolean
  maxReturnItemsPerRequest: number
  allowedReturnReasons: ReadonlyArray<string>
  allowedRefundMethods: ReadonlyArray<string>
  invoiceGracePeriodDays: number
}

export const FULFILLMENT_CONFIG: FulfillmentConfig = {
  returnPolicyDays: 30,
  restockingFeePercent: 0,
  shippingRefundOnReturn: true,
  invoiceCurrency: 'USD',
  invoiceNumberPrefix: 'INV',
  invoicePaymentTermsDays: 30,
  invoiceTaxIdLabel: 'Tax ID',
  carriersEnabled: ['ups', 'fedex', 'dhl', 'usps', 'jne', 'jnt', 'sicepat', 'pos', 'anteraja', 'ninja', 'other'],
  autoGenerateInvoiceOnOrder: true,
  autoGenerateShipmentOnPaid: false,
  requireReturnInspection: true,
  maxReturnItemsPerRequest: 50,
  allowedReturnReasons: [
    'defective',
    'damaged_in_transit',
    'wrong_item',
    'wrong_size',
    'not_as_described',
    'changed_mind',
    'better_price_found',
    'duplicate_order',
    'arrived_late',
    'no_longer_needed',
    'other',
  ],
  allowedRefundMethods: ['original_payment', 'store_credit', 'manual_bank_transfer', 'check', 'cash'],
  invoiceGracePeriodDays: 7,
}

export function getFulfillmentConfig(): FulfillmentConfig {
  return FULFILLMENT_CONFIG
}

export function isCarrierEnabled(carrier: string): boolean {
  return FULFILLMENT_CONFIG.carriersEnabled.includes(carrier)
}

export function isReturnReasonAllowed(reason: string): boolean {
  return FULFILLMENT_CONFIG.allowedReturnReasons.includes(reason)
}

export function isRefundMethodAllowed(method: string): boolean {
  return FULFILLMENT_CONFIG.allowedRefundMethods.includes(method)
}
