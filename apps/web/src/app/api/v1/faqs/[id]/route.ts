import { NextRequest, NextResponse } from 'next/server'
import { getFaqRouteStore } from '@/lib/faq/faq-route-store'
import {
  archiveFaqItem,
  deleteFaqCategory,
  deleteFaqItem,
  publishFaqItem,
  trackFaqView,
  unpublishFaqItem,
  updateFaqCategory,
  updateFaqItem,
  voteFaqHelpful,
} from '@/lib/faq/faq-service'
import { normalizeFaqError } from '@/lib/faq/faq-errors'
import type { UpdateFaqCategoryInput, UpdateFaqItemInput } from '@/lib/faq'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const id = ctx.params.id
    const item = store.items.get(id) ?? store.categories.get(id)
    if (!item) {
      return NextResponse.json({ error: { code: 'not_found', message: `FAQ '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ item })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateFaqItemInput | UpdateFaqCategoryInput
    if (store.items.has(id)) {
      const item = updateFaqItem(store, id, body as UpdateFaqItemInput)
      return NextResponse.json({ item })
    }
    if (store.categories.has(id)) {
      const category = updateFaqCategory(store, id, body as UpdateFaqCategoryInput)
      return NextResponse.json({ category })
    }
    return NextResponse.json({ error: { code: 'not_found', message: `FAQ '${id}' not found`, statusCode: 404 } }, { status: 404 })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const id = ctx.params.id
    if (store.items.has(id)) deleteFaqItem(store, id)
    else if (store.categories.has(id)) deleteFaqCategory(store, id)
    else return NextResponse.json({ error: { code: 'not_found', message: `FAQ '${id}' not found`, statusCode: 404 } }, { status: 404 })
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const id = ctx.params.id
    const action = req.nextUrl.searchParams.get('action') ?? 'view'
    const body = (await req.json().catch(() => ({}))) as { helpful?: boolean }
    if (action === 'view') return NextResponse.json({ item: trackFaqView(store, id) })
    if (action === 'helpful') return NextResponse.json({ item: voteFaqHelpful(store, id, body.helpful ?? true) })
    if (action === 'publish') return NextResponse.json({ item: publishFaqItem(store, id) })
    if (action === 'unpublish') return NextResponse.json({ item: unpublishFaqItem(store, id) })
    if (action === 'archive') return NextResponse.json({ item: archiveFaqItem(store, id) })
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
