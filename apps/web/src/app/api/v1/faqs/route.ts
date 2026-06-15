import { NextRequest, NextResponse } from 'next/server'
import { getFaqRouteStore } from '@/lib/faq/faq-route-store'
import { createFaqCategory, createFaqItem, searchFaqItems, getFaqStats } from '@/lib/faq/faq-service'
import { listAllFaqCategories, listAllFaqItems, listPublishedFaqItems } from '@/lib/faq/faq-store'
import { normalizeFaqError } from '@/lib/faq/faq-errors'
import type { CreateFaqCategoryInput, CreateFaqItemInput } from '@/lib/faq'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const includeUnpublished = req.nextUrl.searchParams.get('includeUnpublished') === 'true'
    const search = req.nextUrl.searchParams.get('q')
    const items = search !== null
      ? searchFaqItems(store, search, includeUnpublished).map((r) => r.item)
      : includeUnpublished ? listAllFaqItems(store) : listPublishedFaqItems(store)
    const categories = listAllFaqCategories(store)
    const stats = getFaqStats(store)
    return NextResponse.json({ items, total: items.length, categories, stats })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getFaqRouteStore()
    const body = (await req.json()) as CreateFaqItemInput | CreateFaqCategoryInput
    if ('code' in body) {
      const category = createFaqCategory(store, body)
      return NextResponse.json({ category }, { status: 201 })
    }
    const item = createFaqItem(store, body)
    return NextResponse.json({ item }, { status: 201 })
  } catch (err) {
    const e = normalizeFaqError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
