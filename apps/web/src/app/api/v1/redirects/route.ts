import { NextRequest, NextResponse } from 'next/server'
import { getSeoRouteStore } from '@/lib/seo/seo-route-store'
import { createRedirect, deleteRedirect } from '@/lib/seo/seo-service'
import { listAllRedirects, listActiveRedirects } from '@/lib/seo/seo-store'
import { normalizeSeoError } from '@/lib/seo/seo-errors'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest) {
  try {
    const store = getSeoRouteStore()
    const activeOnly = req.nextUrl.searchParams.get('active') === 'true'
    const redirects = activeOnly ? listActiveRedirects(store) : listAllRedirects(store)
    return NextResponse.json({ data: redirects })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}

export async function POST(req: NextRequest) {
  try {
    const store = getSeoRouteStore()
    const body = await req.json()
    const redirect = createRedirect(store, body)
    return NextResponse.json({ data: redirect }, { status: 201 })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const store = getSeoRouteStore()
    const id = req.nextUrl.searchParams.get('id')
    if (!id) return NextResponse.json({ error: { code: 'MISSING_ID', message: 'id is required' } }, { status: 400 })
    deleteRedirect(store, id)
    return NextResponse.json({ data: { message: 'Deleted' } })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}
