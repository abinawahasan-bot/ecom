import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { createComment } from '@/lib/blog/blog-service'
import { listAllComments, listCommentsByPost, listCommentsByStatus } from '@/lib/blog/blog-store'
import type { CreateBlogCommentInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const postId = req.nextUrl.searchParams.get('postId')
    const status = req.nextUrl.searchParams.get('status')
    const comments = postId !== null
      ? listCommentsByPost(store, postId)
      : status !== null
        ? listCommentsByStatus(store, status)
        : listAllComments(store)
    return NextResponse.json({ comments, total: comments.length })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const body = (await req.json()) as CreateBlogCommentInput
    const comment = createComment(store, body)
    return NextResponse.json({ comment }, { status: 201 })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
