import { NextRequest, NextResponse } from 'next/server'
import { getCampaignRouteStore } from '@/lib/campaign/campaign-route-store'
import {
  activateCampaign,
  archiveCampaign,
  cancelCampaign,
  completeCampaign,
  deleteCampaign,
  pauseCampaign,
  scheduleCampaign,
  trackCampaignClick,
  trackCampaignConversion,
  trackCampaignImpressions,
  trackCampaignSpend,
  updateCampaign,
} from '@/lib/campaign/campaign-service'
import { normalizeCampaignError } from '@/lib/campaign/campaign-errors'
import type { UpdateCampaignInput } from '@/lib/campaign'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const id = ctx.params.id
    const campaign = store.campaigns.get(id)
    if (!campaign) {
      return NextResponse.json({ error: { code: 'not_found', message: `Campaign '${id}' not found`, statusCode: 404 } }, { status: 404 })
    }
    return NextResponse.json({ campaign })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function PATCH(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const id = ctx.params.id
    const body = (await req.json()) as UpdateCampaignInput
    const campaign = updateCampaign(store, id, body)
    return NextResponse.json({ campaign })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function DELETE(_req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const id = ctx.params.id
    deleteCampaign(store, id)
    return NextResponse.json({ success: true, id })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest, ctx: { params: { id: string } }): Promise<NextResponse> {
  try {
    const store = getCampaignRouteStore()
    const id = ctx.params.id
    const action = req.nextUrl.searchParams.get('action') ?? 'activate'
    const body = (await req.json().catch(() => ({}))) as { n?: number; cents?: number; revenueCents?: number; scheduledFor?: string }
    if (action === 'impression') return NextResponse.json({ campaign: trackCampaignImpressions(store, id, body.n ?? 1) })
    if (action === 'click') return NextResponse.json({ campaign: trackCampaignClick(store, id) })
    if (action === 'conversion') return NextResponse.json({ campaign: trackCampaignConversion(store, id, body.revenueCents ?? 0) })
    if (action === 'spend') return NextResponse.json({ campaign: trackCampaignSpend(store, id, body.cents ?? 0) })
    if (action === 'activate') return NextResponse.json({ campaign: activateCampaign(store, id) })
    if (action === 'pause') return NextResponse.json({ campaign: pauseCampaign(store, id) })
    if (action === 'complete') return NextResponse.json({ campaign: completeCampaign(store, id) })
    if (action === 'cancel') return NextResponse.json({ campaign: cancelCampaign(store, id) })
    if (action === 'archive') return NextResponse.json({ campaign: archiveCampaign(store, id) })
    if (action === 'schedule') {
      if (!body.scheduledFor) {
        return NextResponse.json({ error: { code: 'validation_error', message: 'scheduledFor is required', statusCode: 400 } }, { status: 400 })
      }
      return NextResponse.json({ campaign: scheduleCampaign(store, id, body.scheduledFor) })
    }
    return NextResponse.json({ error: { code: 'invalid_action', message: `Unknown action: ${action}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeCampaignError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
