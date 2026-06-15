import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { createCategory } from '@/lib/blog/blog-service'
import { listAllCategories, listCategories } from '@/lib/blog/blog-store'
import type { CreateBlogCategoryInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
    const categories = includeInactive ? listAllCategories(store) : listCategories(store)
    return NextResponse.json({ categories, total: categories.length })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const body = (await req.json()) as CreateBlogCategoryInput
    const category = createCategory(store, body)
    return NextResponse.json({ category }, { status: 201 })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
