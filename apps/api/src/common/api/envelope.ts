export interface ApiMeta {
  readonly requestId: string
  readonly timestamp: string
  readonly apiVersion: string
  readonly traceId?: string
  readonly pagination?: ApiPagination
  readonly rateLimit?: ApiRateLimit
  readonly deprecation?: ApiDeprecation
  readonly links?: Readonly<Record<string, string>>
  readonly [key: string]: unknown
}

export interface ApiPagination {
  readonly mode: 'cursor' | 'offset'
  readonly page?: number
  readonly perPage?: number
  readonly total?: number
  readonly totalPages?: number
  readonly nextCursor?: string | null
  readonly prevCursor?: string | null
  readonly hasMore: boolean
}

export interface ApiRateLimit {
  readonly limit: number
  readonly remaining: number
  readonly reset: number
  readonly window: '1s' | '10s' | '1m' | '15m' | '1h' | '1d'
}

export interface ApiDeprecation {
  readonly deprecatedAt: string
  readonly sunsetAt: string
  readonly successor?: string
  readonly migrationGuide?: string
}

export interface ApiSuccessEnvelope<T> {
  readonly data: T
  readonly meta: ApiMeta
}

export interface ApiError {
  readonly code: string
  readonly message: string
  readonly status: number
  readonly safe: boolean
  readonly requestId?: string
  readonly traceId?: string
  readonly path?: string
  readonly timestamp: string
  readonly errors?: ReadonlyArray<ApiFieldError>
  readonly context?: Readonly<Record<string, unknown>>
  readonly docs?: string
}

export interface ApiFieldError {
  readonly path: string
  readonly code: string
  readonly message: string
  readonly expected?: string
  readonly received?: string
}

export interface ApiErrorEnvelope {
  readonly error: ApiError
  readonly meta: ApiMeta
}

export function isApiSuccessEnvelope<T>(value: unknown): value is ApiSuccessEnvelope<T> {
  return (
    typeof value === 'object' &&
    value !== null &&
    'data' in value &&
    'meta' in value &&
    !('error' in value)
  )
}

export function isApiErrorEnvelope(value: unknown): value is ApiErrorEnvelope {
  return (
    typeof value === 'object' &&
    value !== null &&
    'error' in value &&
    'meta' in value
  )
}
