export {
  DomainError,
  ValidationError,
  UnauthorizedError,
  ForbiddenError,
  NotFoundError,
  ConflictError,
  RateLimitedError,
  IdempotencyConflictError,
  InvariantViolationError,
  CurrencyMismatchError,
  InvalidMoneyError,
  InvalidIdError,
  OutOfStockError,
  PriceChangedError,
  PaymentDeclinedError,
  PaymentFailedError,
  PaymentProviderError,
  ShippingUnavailableError,
  TaxCalculationError,
  WebhookSignatureInvalidError,
  WebhookDeliveryError,
  TimeoutError,
  ExternalApiError,
  DatabaseError,
  CacheError,
  StorageUploadError,
  EmailDeliveryError,
  SearchIndexUnavailableError,
  isDomainError,
  HTTP_STATUS,
  type ErrorCode,
  type ErrorContext,
} from '@ecom/errors'

import { DomainError, type ErrorContext, type ErrorCode } from '@ecom/errors'

export class ApiError extends DomainError {
  public readonly docsUrl?: string

  public constructor(
    code: ErrorCode,
    message: string,
    options: { context?: ErrorContext; safe?: boolean; cause?: unknown; docsUrl?: string } = {},
  ) {
    super(code, message, options)
    if (options.docsUrl) this.docsUrl = options.docsUrl
  }
}
