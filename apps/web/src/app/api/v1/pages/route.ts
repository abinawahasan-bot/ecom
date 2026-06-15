import { NextRequest, NextResponse } from 'next/server'
import { getPagesRouteStore } from '@/lib/pages/pages-route-store'
import {
  createStaticPage,
  getPagesStats,
  searchStaticPages,
} from '@/lib/pages/pages-service'
import {
  listAllStaticPages,
  listNavigationPages,
  listPublishedStaticPages,
  listTopStaticPagesByViews,
} from '@/lib/pages/pages-store'
import { normalizePagesError } from '@/lib/pages/pages-errors'
import type { CreateStaticPageInput } from '@/lib/pages'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const includeUnpublished = req.nextUrl.searchParams.get('includeUnpublished') === 'true'
    const search = req.nextUrl.searchParams.get('q')
    const topParam = req.nextUrl.searchParams.get('top')
    const navOnly = req.nextUrl.searchParams.get('navigation') === 'true'
    const items = search !== null
      ? searchStaticPages(store, search, includeUnpublished).map((r) => r.page)
      : topParam !== null
        ? listTopStaticPagesByViews(store, Number(topParam) || 5)
        : navOnly
          ? listNavigationPages(store)
          : includeUnpublished ? listAllStaticPages(store) : listPublishedStaticPages(store)
    const stats = getPagesStats(store)
    return NextResponse.json({ items, total: items.length, stats })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const body = (await req.json()) as CreateStaticPageInput
    const item = createStaticPage(store, body)
    return NextResponse.json({ item }, { status: 201 })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
