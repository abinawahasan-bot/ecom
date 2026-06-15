export type ErrorCode =
  | 'VALIDATION_FAILED'
  | 'UNAUTHORIZED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'RATE_LIMITED'
  | 'IDEMPOTENCY_CONFLICT'
  | 'INVARIANT_VIOLATION'
  | 'CURRENCY_MISMATCH'
  | 'INVALID_MONEY'
  | 'INVALID_ID'
  | 'OUT_OF_STOCK'
  | 'PRICE_CHANGED'
  | 'PAYMENT_DECLINED'
  | 'PAYMENT_FAILED'
  | 'PAYMENT_PROVIDER_ERROR'
  | 'SHIPPING_UNAVAILABLE'
  | 'TAX_CALCULATION_FAILED'
  | 'WEBHOOK_SIGNATURE_INVALID'
  | 'WEBHOOK_DELIVERY_FAILED'
  | 'SEARCH_INDEX_UNAVAILABLE'
  | 'STORAGE_UPLOAD_FAILED'
  | 'EMAIL_DELIVERY_FAILED'
  | 'EXTERNAL_API_ERROR'
  | 'DATABASE_ERROR'
  | 'CACHE_ERROR'
  | 'TIMEOUT'
  | 'INTERNAL';

export interface ErrorContext {
  readonly [key: string]: unknown;
}

const STATUS_MAP: Record<ErrorCode, number> = {
  VALIDATION_FAILED: 400,
  UNAUTHORIZED: 401,
  FORBIDDEN: 403,
  NOT_FOUND: 404,
  CONFLICT: 409,
  RATE_LIMITED: 429,
  IDEMPOTENCY_CONFLICT: 409,
  INVARIANT_VIOLATION: 422,
  CURRENCY_MISMATCH: 400,
  INVALID_MONEY: 400,
  INVALID_ID: 400,
  OUT_OF_STOCK: 409,
  PRICE_CHANGED: 409,
  PAYMENT_DECLINED: 402,
  PAYMENT_FAILED: 402,
  PAYMENT_PROVIDER_ERROR: 502,
  SHIPPING_UNAVAILABLE: 400,
  TAX_CALCULATION_FAILED: 500,
  WEBHOOK_SIGNATURE_INVALID: 400,
  WEBHOOK_DELIVERY_FAILED: 502,
  SEARCH_INDEX_UNAVAILABLE: 503,
  STORAGE_UPLOAD_FAILED: 500,
  EMAIL_DELIVERY_FAILED: 502,
  EXTERNAL_API_ERROR: 502,
  DATABASE_ERROR: 503,
  CACHE_ERROR: 503,
  TIMEOUT: 504,
  INTERNAL: 500,
};

export const HTTP_STATUS: Record<string, number> = STATUS_MAP;

export class DomainError extends Error {
  public readonly code: ErrorCode;
  public readonly status: number;
  public readonly context: ErrorContext;
  public readonly safe: boolean;

  public constructor(
    code: ErrorCode,
    message: string,
    options: { context?: ErrorContext; safe?: boolean; cause?: unknown } = {},
  ) {
    super(message);
    this.name = 'DomainError';
    this.code = code;
    this.status = STATUS_MAP[code] ?? 500;
    this.safe = options.safe ?? this.status < 500;
    this.context = options.context ?? {};

    if (options.cause) {
      this.cause = options.cause;
    }
  }

  public toJSON(): Record<string, unknown> {
    return {
      code: this.code,
      status: this.status,
      message: this.message,
      safe: this.safe,
      context: this.context,
    };
  }
}

export function isDomainError(err: unknown): err is DomainError {
  return err instanceof DomainError;
}

export class ValidationError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('VALIDATION_FAILED', message, { context, safe: true });
    this.name = 'ValidationError';
  }
}

export class UnauthorizedError extends DomainError {
  public constructor(message = 'Authentication required') {
    super('UNAUTHORIZED', message, { safe: true });
    this.name = 'UnauthorizedError';
  }
}

export class ForbiddenError extends DomainError {
  public constructor(message = 'Forbidden') {
    super('FORBIDDEN', message, { safe: true });
    this.name = 'ForbiddenError';
  }
}

export class NotFoundError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('NOT_FOUND', message, { context, safe: true });
    this.name = 'NotFoundError';
  }
}

export class ConflictError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('CONFLICT', message, { context, safe: true });
    this.name = 'ConflictError';
  }
}

export class RateLimitedError extends DomainError {
  public readonly retryAfterSeconds: number;

  public constructor(message: string, retryAfterSeconds: number) {
    super('RATE_LIMITED', message, {
      context: { retryAfterSeconds },
      safe: true,
    });
    this.name = 'RateLimitedError';
    this.retryAfterSeconds = retryAfterSeconds;
  }
}

export class IdempotencyConflictError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('IDEMPOTENCY_CONFLICT', message, { context, safe: true });
    this.name = 'IdempotencyConflictError';
  }
}

export class InvariantViolationError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('INVARIANT_VIOLATION', message, { context, safe: true });
    this.name = 'InvariantViolationError';
  }
}

export class CurrencyMismatchError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('CURRENCY_MISMATCH', message, { context, safe: true });
    this.name = 'CurrencyMismatchError';
  }
}

export class InvalidMoneyError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('INVALID_MONEY', message, { context, safe: true });
    this.name = 'InvalidMoneyError';
  }
}

export class InvalidIdError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('INVALID_ID', message, { context, safe: true });
    this.name = 'InvalidIdError';
  }
}

export class OutOfStockError extends DomainError {
  public constructor(variantId: string, requested: number, available: number) {
    super('OUT_OF_STOCK', `Out of stock: variant ${variantId}`, {
      context: { variantId, requested, available },
      safe: true,
    });
    this.name = 'OutOfStockError';
  }
}

export class PriceChangedError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('PRICE_CHANGED', message, { context, safe: true });
    this.name = 'PriceChangedError';
  }
}

export class PaymentDeclinedError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('PAYMENT_DECLINED', message, { context, safe: true });
    this.name = 'PaymentDeclinedError';
  }
}

export class PaymentFailedError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('PAYMENT_FAILED', message, { context, safe: true });
    this.name = 'PaymentFailedError';
  }
}

export class PaymentProviderError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('PAYMENT_PROVIDER_ERROR', message, { context, safe: true });
    this.name = 'PaymentProviderError';
  }
}

export class ShippingUnavailableError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('SHIPPING_UNAVAILABLE', message, { context, safe: true });
    this.name = 'ShippingUnavailableError';
  }
}

export class TaxCalculationError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('TAX_CALCULATION_FAILED', message, { context, safe: false });
    this.name = 'TaxCalculationError';
  }
}

export class WebhookSignatureInvalidError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('WEBHOOK_SIGNATURE_INVALID', message, { context, safe: true });
    this.name = 'WebhookSignatureInvalidError';
  }
}

export class WebhookDeliveryError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('WEBHOOK_DELIVERY_FAILED', message, { context, safe: false });
    this.name = 'WebhookDeliveryError';
  }
}

export class TimeoutError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('TIMEOUT', message, { context, safe: true });
    this.name = 'TimeoutError';
  }
}

export class ExternalApiError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('EXTERNAL_API_ERROR', message, { context, safe: false });
    this.name = 'ExternalApiError';
  }
}

export class DatabaseError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('DATABASE_ERROR', message, { context, safe: false });
    this.name = 'DatabaseError';
  }
}

export class CacheError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('CACHE_ERROR', message, { context, safe: false });
    this.name = 'CacheError';
  }
}

export class StorageUploadError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('STORAGE_UPLOAD_FAILED', message, { context, safe: false });
    this.name = 'StorageUploadError';
  }
}

export class EmailDeliveryError extends DomainError {
  public constructor(message: string, context?: ErrorContext) {
    super('EMAIL_DELIVERY_FAILED', message, { context, safe: false });
    this.name = 'EmailDeliveryError';
  }
}

export class SearchIndexUnavailableError extends DomainError {
  public constructor(message = 'Search is temporarily unavailable') {
    super('SEARCH_INDEX_UNAVAILABLE', message, { safe: true });
    this.name = 'SearchIndexUnavailableError';
  }
}
