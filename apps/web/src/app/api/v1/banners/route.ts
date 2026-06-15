import { NextRequest, NextResponse } from 'next/server'
import { normalizeBannerError } from '@/lib/banner'
import { getBannerRouteStore } from '@/lib/banner/banner-route-store'
import { autoExpireBanners, createBanner, getActiveBannersForPlacement, getBannersByCountry } from '@/lib/banner/banner-service'
import { listActiveBanners, listAllBanners, listBannersByStatus } from '@/lib/banner/banner-store'
import type { CreateBannerInput } from '@/lib/banner'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const at = req.nextUrl.searchParams.get('at') ?? new Date().toISOString()
    autoExpireBanners(store, at)
    const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
    const status = req.nextUrl.searchParams.get('status')
    const placement = req.nextUrl.searchParams.get('placement')
    const country = req.nextUrl.searchParams.get('country')
    const banners = country !== null
      ? getBannersByCountry(store, country, at)
      : placement !== null
        ? getActiveBannersForPlacement(store, placement, at)
        : status !== null
          ? listBannersByStatus(store, status)
          : (includeInactive ? listAllBanners(store) : listActiveBanners(store, at))
    void getBannersByCountry
    return NextResponse.json({ banners, total: banners.length, at })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getBannerRouteStore()
    const body = (await req.json()) as CreateBannerInput
    const banner = createBanner(store, body)
    return NextResponse.json({ banner }, { status: 201 })
  } catch (err) {
    const e = normalizeBannerError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
