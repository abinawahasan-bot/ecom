import { NextRequest, NextResponse } from 'next/server'
import { normalizeBannerError } from '@/lib/banner'
import { getBannerRouteStore } from '@/lib/banner/banner-route-store'
import {
  activateBanner,
  archiveBanner,
  deleteBanner,
  expireBanner,
  pauseBanner,
  scheduleBanner,
  trackBannerClick,
  trackBannerConversion,
  trackBannerView,
  updateBanner,
} from '@/lib/banner/banner-service'
import type { UpdateBannerInput } from '@/lib/banner'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const id = ctx.params.id
    const banner = store.banners.get(id)
    if (!banner) {
      return NextResponse.json({ error: { code: 'not_found', message: `Banner '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ banner })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateBannerInput
    const banner = updateBanner(store, id, body)
    return NextResponse.json({ banner })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const id = ctx.params.id
    deleteBanner(store, id)
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const id = ctx.params.id
    const action = req.nextUrl.searchParams.get('action') ?? 'view'
    if (action === 'view') return NextResponse.json({ banner: trackBannerView(store, id) })
    if (action === 'click') return NextResponse.json({ banner: trackBannerClick(store, id) })
    if (action === 'conversion') return NextResponse.json({ banner: trackBannerConversion(store, id) })
    if (action === 'activate') return NextResponse.json({ banner: activateBanner(store, id) })
    if (action === 'pause') return NextResponse.json({ banner: pauseBanner(store, id) })
    if (action === 'archive') return NextResponse.json({ banner: archiveBanner(store, id) })
    if (action === 'schedule') return NextResponse.json({ banner: scheduleBanner(store, id) })
    if (action === 'expire') return NextResponse.json({ banner: expireBanner(store, id) })
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
