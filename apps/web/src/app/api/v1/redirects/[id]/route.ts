import { NextRequest, NextResponse } from 'next/server'
import { getSeoRouteStore } from '@/lib/seo/seo-route-store'
import { updateRedirect, recordRedirectHit } from '@/lib/seo/seo-service'
import { getRedirectById } from '@/lib/seo/seo-store'
import { normalizeSeoError } from '@/lib/seo/seo-errors'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getSeoRouteStore()
    const redirect = getRedirectById(store, params.id)
    if (!redirect) return NextResponse.json({ error: { code: 'NOT_FOUND', message: `Redirect ${params.id} not found` } }, { status: 404 })
    return NextResponse.json({ data: redirect })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}

export async function PATCH(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getSeoRouteStore()
    const body = await req.json()
    const redirect = updateRedirect(store, params.id, body)
    return NextResponse.json({ data: redirect })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}

export async function POST(req: NextRequest, { params }: { params: { id: string } }) {
  try {
    const store = getSeoRouteStore()
    const { action } = await req.json()
    if (action === 'hit') {
      const redirect = recordRedirectHit(store, params.id)
      return NextResponse.json({ data: redirect })
    }
    return NextResponse.json({ error: { code: 'INVALID_ACTION', message: `Unknown action: ${action}` } }, { status: 400 })
  } catch (err) {
    const e = normalizeSeoError(err)
    return NextResponse.json({ error: e }, { status: e.status })
  }
}
