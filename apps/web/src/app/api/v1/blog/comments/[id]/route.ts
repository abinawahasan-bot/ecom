import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { approveComment, deleteComment, incrementCommentHelpful, markCommentSpam, rejectComment, updateComment } from '@/lib/blog/blog-service'
import type { UpdateBlogCommentInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const comment = store.comments.get(id)
    if (!comment) {
      return NextResponse.json({ error: { code: 'not_found', message: `Comment '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ comment })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateBlogCommentInput
    const comment = updateComment(store, id, body)
    return NextResponse.json({ comment })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const id = ctx.params.id
    deleteComment(store, id)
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
    const action = req.nextUrl.searchParams.get('action') ?? 'helpful'
    if (action === 'approve') {
      const body = (await req.json().catch(() => ({}))) as { moderatedBy?: string }
      const comment = approveComment(store, id, body.moderatedBy ?? 'system')
      return NextResponse.json({ comment })
    }
    if (action === 'reject') {
      const body = (await req.json().catch(() => ({}))) as { moderatedBy?: string }
      const comment = rejectComment(store, id, body.moderatedBy ?? 'system')
      return NextResponse.json({ comment })
    }
    if (action === 'spam') {
      const body = (await req.json().catch(() => ({}))) as { moderatedBy?: string }
      const comment = markCommentSpam(store, id, body.moderatedBy ?? 'system')
      return NextResponse.json({ comment })
    }
    if (action === 'helpful') {
      const comment = incrementCommentHelpful(store, id)
      return NextResponse.json({ comment })
    }
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
