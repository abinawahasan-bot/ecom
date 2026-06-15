import { NextRequest, NextResponse } from 'next/server'
import { getPagesRouteStore } from '@/lib/pages/pages-route-store'
import { getStaticPageById } from '@/lib/pages/pages-store'
import {
  archiveStaticPage,
  deleteStaticPage,
  publishStaticPage,
  trackStaticPageShare,
  trackStaticPageView,
  unpublishStaticPage,
  updateStaticPage,
} from '@/lib/pages/pages-service'
import { normalizePagesError } from '@/lib/pages/pages-errors'
import type { UpdateStaticPageInput } from '@/lib/pages'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const id = ctx.params.id
    const item = getStaticPageById(store, id)
    if (!item) {
      return NextResponse.json({ error: { code: 'not_found', message: `StaticPage '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ item })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateStaticPageInput
    const item = updateStaticPage(store, id, body)
    return NextResponse.json({ item })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const id = ctx.params.id
    deleteStaticPage(store, id)
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getPagesRouteStore()
    const id = ctx.params.id
    const action = req.nextUrl.searchParams.get('action') ?? 'view'
    if (action === 'view') return NextResponse.json({ item: trackStaticPageView(store, id) })
    if (action === 'share') return NextResponse.json({ item: trackStaticPageShare(store, id) })
    if (action === 'publish') return NextResponse.json({ item: publishStaticPage(store, id) })
    if (action === 'unpublish') return NextResponse.json({ item: unpublishStaticPage(store, id) })
    if (action === 'archive') return NextResponse.json({ item: archiveStaticPage(store, id) })
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizePagesError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
