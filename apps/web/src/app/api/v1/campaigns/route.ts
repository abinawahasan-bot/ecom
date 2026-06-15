import { NextRequest, NextResponse } from 'next/server'
import { getCampaignRouteStore } from '@/lib/campaign/campaign-route-store'
import { autoCompleteCampaigns, createCampaign, getCampaignStats } from '@/lib/campaign/campaign-service'
import { listActiveCampaigns, listAllCampaigns, listCampaignsByStatus } from '@/lib/campaign/campaign-store'
import { normalizeCampaignError } from '@/lib/campaign/campaign-errors'
import type { CreateCampaignInput } from '@/lib/campaign'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const at = req.nextUrl.searchParams.get('at') ?? new Date().toISOString()
    autoCompleteCampaigns(store, at)
    const includeInactive = req.nextUrl.searchParams.get('includeInactive') === 'true'
    const status = req.nextUrl.searchParams.get('status')
    const channel = req.nextUrl.searchParams.get('channel')
    const campaigns = status !== null
      ? listCampaignsByStatus(store, status)
      : includeInactive
        ? listAllCampaigns(store)
        : listActiveCampaigns(store, at)
    void channel
    const stats = getCampaignStats(store)
    return NextResponse.json({ campaigns, total: campaigns.length, stats, at })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const body = (await req.json()) as CreateCampaignInput
    const campaign = createCampaign(store, body)
    return NextResponse.json({ campaign }, { status: 201 })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
