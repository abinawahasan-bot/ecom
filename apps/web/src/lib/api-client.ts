export interface ApiErrorBody {
  code: string
  message: string
  errors?: Array<{ path: string; message: string; code: string }>
  details?: Record<string, unknown>
  path?: string
  timestamp?: string
}

export class ApiError extends Error {
  readonly code: string
  readonly status: number
  readonly errors?: ApiErrorBody['errors']
  readonly details?: Record<string, unknown>

  constructor(message: string, options: { status: number; code: string; errors?: ApiErrorBody['errors']; details?: Record<string, unknown> }) {
    super(message)
    this.name = 'ApiError'
    this.status = options.status
    this.code = options.code
    if (options.errors) this.errors = options.errors
    if (options.details) this.details = options.details
  }

  get isUnauthorized() {
    return this.status === 401
  }
  get isForbidden() {
    return this.status === 403
  }
  get isRateLimited() {
    return this.status === 429
  }
  get isValidationError() {
    return this.status === 400
  }
  get isNotFound() {
    return this.status === 404
  }

  fieldError(name: string): string | undefined {
    return this.errors?.find(e => e.path === name)?.message
  }
}

const ACCESS_TOKEN_COOKIE = process.env.AUTH_ACCESS_TOKEN_COOKIE ?? 'mdn_at'
const REFRESH_TOKEN_COOKIE = process.env.AUTH_REFRESH_TOKEN_COOKIE ?? 'mdn_rt'

export interface ApiRequestOptions extends Omit<RequestInit, 'body' | 'headers'> {
  body?: unknown
  headers?: Record<string, string>
  skipAuth?: boolean
  accessToken?: string
  signal?: AbortSignal
  timeoutMs?: number
  baseUrl?: string
}

export interface ApiSuccess<T> {
  data: T
  meta?: { requestId?: string }
}

function buildUrl(path: string, baseUrl?: string): string {
  if (path.startsWith('http')) return path
  const base = (baseUrl ?? '/api').replace(/\/$/, '')
  const normalized = path.startsWith('/') ? path : `/${path}`
  return `${base}/v1${normalized}`
}

function readCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = document.cookie.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return match ? decodeURIComponent(match[1]!) : null
}

function writeCookie(name: string, value: string, maxAgeSec: number): void {
  if (typeof document === 'undefined') return
  const secure = window.location.protocol === 'https:' ? '; Secure' : ''
  document.cookie = `${name}=${encodeURIComponent(value)}; Path=/; Max-Age=${maxAgeSec}; SameSite=Lax${secure}`
}

function clearCookie(name: string): void {
  if (typeof document === 'undefined') return
  document.cookie = `${name}=; Path=/; Max-Age=0; SameSite=Lax`
}

export function setAuthCookies(tokens: { accessToken: string; refreshToken: string; accessTokenExpiresAt: string; refreshTokenExpiresAt: string }): void {
  const accessMaxAge = Math.max(60, Math.floor((new Date(tokens.accessTokenExpiresAt).getTime() - Date.now()) / 1000))
  const refreshMaxAge = Math.max(60, Math.floor((new Date(tokens.refreshTokenExpiresAt).getTime() - Date.now()) / 1000))
  writeCookie(ACCESS_TOKEN_COOKIE, tokens.accessToken, accessMaxAge)
  writeCookie(REFRESH_TOKEN_COOKIE, tokens.refreshToken, refreshMaxAge)
}

export function clearAuthCookies(): void {
  clearCookie(ACCESS_TOKEN_COOKIE)
  clearCookie(REFRESH_TOKEN_COOKIE)
}

export function getAccessToken(): string | null {
  return readCookie(ACCESS_TOKEN_COOKIE)
}

export function getRefreshToken(): string | null {
  return readCookie(REFRESH_TOKEN_COOKIE)
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const url = buildUrl(path, options.baseUrl)
  const controller = new AbortController()
  const timeoutMs = options.timeoutMs ?? 30_000
  const timeout = setTimeout(() => controller.abort(), timeoutMs)
  const externalSignal = options.signal
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort()
    externalSignal.addEventListener('abort', () => controller.abort(), { once: true })
  }

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...(options.body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    ...options.headers,
  }
  if (!options.skipAuth) {
    const token = options.accessToken ?? getAccessToken()
    if (token) headers['Authorization'] = `Bearer ${token}`
  }

  let response: Response
  try {
    response = await fetch(url, {
      ...options,
      headers,
      ...(options.body !== undefined ? { body: JSON.stringify(options.body) } : {}),
      credentials: 'include',
      signal: controller.signal,
    })
  } catch (err) {
    clearTimeout(timeout)
    if (controller.signal.aborted) {
      throw new ApiError('Request was aborted', { status: 0, code: 'ABORTED' })
    }
    const message = err instanceof Error ? err.message : 'Network error'
    throw new ApiError(message, { status: 0, code: 'NETWORK_ERROR' })
  }
  clearTimeout(timeout)

  const text = await response.text()
  let payload: unknown
  if (text.length > 0) {
    try {
      payload = JSON.parse(text)
    } catch {
      payload = { code: 'INVALID_RESPONSE', message: text }
    }
  } else {
    payload = null
  }

  if (!response.ok) {
    const body = (payload ?? {}) as ApiErrorBody
    throw new ApiError(body.message ?? response.statusText, {
      status: response.status,
      code: body.code ?? 'ERROR',
      ...(body.errors ? { errors: body.errors } : {}),
      ...(body.details ? { details: body.details } : {}),
    })
  }

  if (payload && typeof payload === 'object' && 'data' in payload) {
    return (payload as ApiSuccess<T>).data
  }
  return payload as T
}

export const api = {
  get: <T>(path: string, options?: Omit<ApiRequestOptions, 'body' | 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'GET' }),
  post: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'POST', body }),
  put: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'PUT', body }),
  patch: <T>(path: string, body?: unknown, options?: Omit<ApiRequestOptions, 'body' | 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'PATCH', body }),
  delete: <T>(path: string, options?: Omit<ApiRequestOptions, 'body' | 'method'>) =>
    apiRequest<T>(path, { ...options, method: 'DELETE' }),
}
