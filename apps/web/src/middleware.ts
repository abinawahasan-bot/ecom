import { NextResponse, type NextRequest } from 'next/server'
import type { Redirect } from '@/lib/seo/seo-types'
import { siteConfig } from '@/lib/config'

const ACCESS_TOKEN_COOKIE = process.env.AUTH_ACCESS_TOKEN_COOKIE ?? 'mdn_at'
const REFRESH_TOKEN_COOKIE = process.env.AUTH_REFRESH_TOKEN_COOKIE ?? 'mdn_rt'

const PROTECTED_PATHS = ['/account', '/admin']
const AUTH_PATHS = ['/login', '/signup', '/forgot-password', '/reset-password', '/verify-email']

const RATE_LIMIT_PER_MINUTE = Number(process.env.RATE_LIMIT_PER_MINUTE ?? 120)
const RATE_LIMIT_WINDOW_MS = 60_000

const buckets = new Map<string, { count: number; resetAt: number }>()

let redirectCache: Redirect[] | null = null
let redirectCacheTime = 0

function readCookieFromHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null
  const escaped = name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const match = cookieHeader.match(new RegExp(`(?:^|; )${escaped}=([^;]*)`))
  return match ? match[1]! : null
}

function getClientKey(req: NextRequest): string {
  const fwd = req.headers.get('x-forwarded-for')
  if (fwd) return fwd.split(',')[0]!.trim()
  const real = req.headers.get('x-real-ip')
  if (real) return real
  return req.ip ?? 'unknown'
}

function checkRateLimit(key: string): { allowed: boolean; remaining: number; resetAt: number } {
  const now = Date.now()
  const bucket = buckets.get(key)
  if (!bucket || bucket.resetAt < now) {
    buckets.set(key, { count: 1, resetAt: now + RATE_LIMIT_WINDOW_MS })
    return { allowed: true, remaining: RATE_LIMIT_PER_MINUTE - 1, resetAt: now + RATE_LIMIT_WINDOW_MS }
  }
  bucket.count += 1
  if (bucket.count > RATE_LIMIT_PER_MINUTE) {
    return { allowed: false, remaining: 0, resetAt: bucket.resetAt }
  }
  return { allowed: true, remaining: RATE_LIMIT_PER_MINUTE - bucket.count, resetAt: bucket.resetAt }
}

function getSecurityHeaders(): Record<string, string> {
  return {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-DNS-Prefetch-Control': 'on',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=(self), interest-cohort=()',
    'Strict-Transport-Security': 'max-age=63072000; includeSubDomains; preload',
    'X-XSS-Protection': '1; mode=block',
  }
}

async function matchRedirect(pathname: string): Promise<Redirect | null> {
  if (!redirectCache || Date.now() - redirectCacheTime > 30_000) {
    try {
      const baseUrl = siteConfig.url
      const res = await fetch(`${baseUrl}/api/v1/redirects?active=true`)
      if (res.ok) {
        const json = (await res.json()) as { data: Redirect[] }
        redirectCache = json.data
        redirectCacheTime = Date.now()
      }
    } catch {
      redirectCache = null
    }
  }

  if (!redirectCache) return null

  for (const r of redirectCache) {
    if (!r.active) continue
    if (r.wildcard) {
      const prefix = r.source.replace('*', '')
      if (pathname.startsWith(prefix)) {
        return r
      }
    }
    if (r.source === pathname) {
      return r
    }
  }
  return null
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const cookieHeader = request.headers.get('cookie')
  const accessToken = readCookieFromHeader(cookieHeader, ACCESS_TOKEN_COOKIE)
  const refreshToken = readCookieFromHeader(cookieHeader, REFRESH_TOKEN_COOKIE)
  const isAuthed = Boolean(accessToken ?? refreshToken)

  const clientKey = getClientKey(request)
  const rate = checkRateLimit(clientKey)

  if (!rate.allowed) {
    return new NextResponse('Too Many Requests', {
      status: 429,
      headers: {
        'Retry-After': String(Math.ceil((rate.resetAt - Date.now()) / 1000)),
        'X-RateLimit-Limit': String(RATE_LIMIT_PER_MINUTE),
        'X-RateLimit-Remaining': '0',
        'X-RateLimit-Reset': String(Math.ceil(rate.resetAt / 1000)),
      },
    })
  }

  // SEO Redirects
  if (!pathname.startsWith('/_next') && !pathname.startsWith('/api')) {
    const redirect = await matchRedirect(pathname)
    if (redirect) {
      const url = request.nextUrl.clone()
      url.pathname = redirect.target
      return NextResponse.redirect(url, redirect.type)
    }
  }

  if (PROTECTED_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))) {
    if (!isAuthed) {
      const url = request.nextUrl.clone()
      url.pathname = '/login'
      url.searchParams.set('callbackUrl', `${pathname}${search}`)
      return NextResponse.redirect(url)
    }
  }

  if (AUTH_PATHS.some(p => pathname === p || pathname.startsWith(`${p}/`))) {
    if (isAuthed) {
      const url = request.nextUrl.clone()
      url.pathname = '/account'
      url.search = ''
      return NextResponse.redirect(url)
    }
  }

  const response = NextResponse.next()
  const headers = getSecurityHeaders()
  for (const [k, v] of Object.entries(headers)) {
    response.headers.set(k, v)
  }
  response.headers.set('x-pathname', pathname)
  response.headers.set('X-RateLimit-Limit', String(RATE_LIMIT_PER_MINUTE))
  response.headers.set('X-RateLimit-Remaining', String(rate.remaining))
  response.headers.set('X-RateLimit-Reset', String(Math.ceil(rate.resetAt / 1000)))
  return response
}

export const config = {
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|robots.txt|sitemap.xml|public|.*\\.(?:png|jpg|jpeg|gif|webp|svg|ico|woff|woff2|ttf|eot)).*)',
  ],
}
