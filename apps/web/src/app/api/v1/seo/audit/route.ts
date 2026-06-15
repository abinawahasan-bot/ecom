import { NextRequest, NextResponse } from 'next/server'
import { runSeoAudit } from '@/lib/seo/seo-service'
import { createSeoStore } from '@/lib/seo/seo-store'
import { normalizeSeoError } from '@/lib/seo/seo-errors'
import type { SeoMeta } from '@/lib/seo/seo-types'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const store = createSeoStore()

export async function GET(req: NextRequest) {
  try {
    const url = req.nextUrl.searchParams.get('url')
    if (!url) return NextResponse.json({ error: { code: 'MISSING_URL', message: 'url is required' } }, { status: 400 })

    const meta: SeoMeta = {
      title: req.nextUrl.searchParams.get('title') ?? '',
      description: req.nextUrl.searchParams.get('description') ?? '',
      keywords: req.nextUrl.searchParams.get('keywords')?.split(',').filter(Boolean) ?? [],
      canonicalUrl: req.nextUrl.searchParams.get('canonical') ?? undefined,
      noindex: req.nextUrl.searchParams.get('noindex') === 'true',
      nofollow: req.nextUrl.searchParams.get('nofollow') === 'true',
    }
    const content = req.nextUrl.searchParams.get('content') ?? ''

    const result = runSeoAudit(store, url, meta, content)
    return NextResponse.json({ data: result })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json()
    const result = runSeoAudit(store, body.url, body.meta, body.content ?? '')
    return NextResponse.json({ data: result })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}
