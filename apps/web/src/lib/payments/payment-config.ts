import type { Currency, PaymentProvider, ProviderServiceConfig } from './payment-types'

export interface PaymentSystemConfig {
  defaultProvider: PaymentProvider
  defaultCurrency: Currency
  supportedCurrencies: Currency[]
  supportedProviders: PaymentProvider[]
  providers: Partial<Record<PaymentProvider, ProviderServiceConfig>>
  idempotencyTtlSeconds: number
  webhookClockSkewSeconds: number
  refundWindowDays: number
  defaultReturnUrl: string
  defaultCancelUrl: string
  enableTestMode: boolean
  callbackBaseUrl: string
}

function env(name: string, fallback: string): string {
  if (typeof process !== 'undefined' && process.env && process.env[name]) {
    return process.env[name]!
  }
  return fallback
}

function envOpt(name: string): string | undefined {
  if (typeof process !== 'undefined' && process.env && process.env[name]) {
    return process.env[name]
  }
  return undefined
}

function parseBool(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined) return fallback
  return value === '1' || value.toLowerCase() === 'true' || value.toLowerCase() === 'yes'
}

export const PAYMENT_CONFIG: PaymentSystemConfig = {
  defaultProvider: (envOpt('PAYMENTS_DEFAULT_PROVIDER') as PaymentProvider | undefined) ?? 'stripe',
  defaultCurrency: (envOpt('PAYMENTS_DEFAULT_CURRENCY') as Currency | undefined) ?? 'USD',
  supportedCurrencies: (envOpt('PAYMENTS_SUPPORTED_CURRENCIES')?.split(',') as Currency[] | undefined) ?? ['USD', 'EUR', 'GBP', 'JPY', 'IDR', 'AUD', 'CAD', 'SGD'],
  supportedProviders: (envOpt('PAYMENTS_SUPPORTED_PROVIDERS')?.split(',') as PaymentProvider[] | undefined) ?? ['stripe', 'midtrans'],
  enableTestMode: parseBool(envOpt('PAYMENTS_TEST_MODE'), true),
  callbackBaseUrl: env('PAYMENTS_CALLBACK_BASE_URL', 'https://api.meridian.test'),
  defaultReturnUrl: env('PAYMENTS_DEFAULT_RETURN_URL', 'https://meridian.test/checkout/return'),
  defaultCancelUrl: env('PAYMENTS_DEFAULT_CANCEL_URL', 'https://meridian.test/checkout/cancel'),
  idempotencyTtlSeconds: 86_400,
  webhookClockSkewSeconds: 300,
  refundWindowDays: 180,
  providers: {
    stripe: {
      provider: 'stripe',
      apiKey: envOpt('STRIPE_SECRET_KEY') ?? 'sk_test_placeholder',
      publishableKey: envOpt('STRIPE_PUBLISHABLE_KEY') ?? 'pk_test_placeholder',
      webhookSecret: envOpt('STRIPE_WEBHOOK_SECRET') ?? 'whsec_test_placeholder',
      environment: parseBool(envOpt('STRIPE_LIVE_MODE'), false) ? 'production' : 'sandbox',
      apiBaseUrl: env('STRIPE_API_BASE_URL', 'https://api.stripe.com/v1'),
      defaultCurrency: (envOpt('STRIPE_DEFAULT_CURRENCY') as Currency | undefined) ?? 'USD',
      timeoutMs: 30_000,
    },
    midtrans: {
      provider: 'midtrans',
      apiKey: envOpt('MIDTRANS_SERVER_KEY') ?? 'SB-Mid-server-placeholder',
      publishableKey: envOpt('MIDTRANS_CLIENT_KEY') ?? 'SB-Mid-client-placeholder',
      webhookSecret: envOpt('MIDTRANS_CALLBACK_VERIFICATION_KEY') ?? 'midtrans-verify-placeholder',
      environment: parseBool(envOpt('MIDTRANS_PRODUCTION'), false) ? 'production' : 'sandbox',
      apiBaseUrl: env('MIDTRANS_API_BASE_URL', 'https://api.sandbox.midtrans.com/v2'),
      defaultCurrency: (envOpt('MIDTRANS_DEFAULT_CURRENCY') as Currency | undefined) ?? 'IDR',
      timeoutMs: 30_000,
    },
  },
}

export function isProviderEnabled(provider: PaymentProvider, config: PaymentSystemConfig = PAYMENT_CONFIG): boolean {
  return config.supportedProviders.includes(provider) && Boolean(config.providers[provider]?.apiKey)
}

export function getProviderConfig(provider: PaymentProvider, config: PaymentSystemConfig = PAYMENT_CONFIG): ProviderServiceConfig {
  const cfg = config.providers[provider]
  if (!cfg) {
    throw new Error(`Provider ${provider} is not configured`)
  }
  return cfg
}
