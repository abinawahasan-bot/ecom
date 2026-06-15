import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { deleteCategory, updateCategory } from '@/lib/blog/blog-service'
import type { UpdateBlogCategoryInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const category = store.categories.get(id)
    if (!category) {
      return NextResponse.json({ error: { code: 'not_found', message: `Category '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ category })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateBlogCategoryInput
    const category = updateCategory(store, id, body)
    return NextResponse.json({ category })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    deleteCategory(store, id)
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
