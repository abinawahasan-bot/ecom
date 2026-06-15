import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import {
  archivePost,
  deletePost,
  incrementPostViewCount,
  publishPost,
  schedulePost,
  updatePost,
} from '@/lib/blog/blog-service'
import type { UpdateBlogPostInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const post = store.posts.get(id)
    if (!post) {
      return NextResponse.json({ error: { code: 'not_found', message: `Post '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ post })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateBlogPostInput
    const post = updatePost(store, id, body)
    return NextResponse.json({ post })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    deletePost(store, id)
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const action = req.nextUrl.searchParams.get('action') ?? 'view'
    if (action === 'view') {
      const post = incrementPostViewCount(store, id)
      return NextResponse.json({ post })
    }
    if (action === 'publish') {
      const post = publishPost(store, id)
      return NextResponse.json({ post })
    }
    if (action === 'archive') {
      const post = archivePost(store, id)
      return NextResponse.json({ post })
    }
    if (action === 'schedule') {
      const body = (await req.json()) as { scheduledFor: string }
      const post = schedulePost(store, id, body.scheduledFor)
      return NextResponse.json({ post })
    }
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
