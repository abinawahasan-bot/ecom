import { NextRequest, NextResponse } from 'next/server'
import { normalizeBlogError } from '@/lib/blog'
import { getBlogRouteStore } from '@/lib/blog/blog-route-store'
import { createPost } from '@/lib/blog/blog-service'
import { listAllPosts, listPosts, listPostsByCategory, listPostsByTag } from '@/lib/blog/blog-store'
import type { CreateBlogPostInput } from '@/lib/blog'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const includeNonPublished = req.nextUrl.searchParams.get('includeNonPublished') === 'true'
    const category = req.nextUrl.searchParams.get('category')
    const tag = req.nextUrl.searchParams.get('tag')
    const posts = category !== null
      ? listPostsByCategory(store, category)
      : tag !== null
        ? listPostsByTag(store, tag)
        : (includeNonPublished ? listAllPosts(store) : listPosts(store))
    return NextResponse.json({ posts, total: posts.length })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBlogRouteStore()
    const body = (await req.json()) as CreateBlogPostInput
    const post = createPost(store, body)
    return NextResponse.json({ post }, { status: 201 })
  } catch (err) {
    const e = normalizeBlogError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
