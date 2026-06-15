import { NextRequest, NextResponse } from 'next/server'
import { getAnalyticsRouteStore } from '@/lib/analytics/analytics-route-store'
import {
  getAnalyticsStats,
  recordChannelBreakdown,
  recordDeviceBreakdown,
  recordFunnelStep,
  recordKpi,
  recordTimeseriesPoint,
} from '@/lib/analytics/analytics-service'
import { listChannels, listDevices, listFunnels, listKpis, listTimeseries } from '@/lib/analytics/analytics-store'
import { normalizeAnalyticsError } from '@/lib/analytics/analytics-errors'
import type { AnalyticsChannel, AnalyticsDevice, AnalyticsGoal, AnalyticsMetric, AnalyticsPeriod } from '@/lib/analytics'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET(_req: NextRequest): Promise<NextResponse> {
  try {
    const store = getAnalyticsRouteStore()
    const stats = getAnalyticsStats(store)
    return NextResponse.json({
      kpis: listKpis(store),
      timeseries: listTimeseries(store),
      channels: listChannels(store),
      devices: listDevices(store),
      funnels: listFunnels(store),
      stats,
    })
  } catch (err) {
    const e = normalizeAnalyticsError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const store = getAnalyticsRouteStore()
    const body = (await req.json()) as { kind: 'kpi' | 'timeseries' | 'channel' | 'device' | 'funnel'; data: Record<string, unknown> }
    if (body.kind === 'kpi') {
      const k = recordKpi(store, body.data as { metric: AnalyticsMetric; period: AnalyticsPeriod; value: number; previousValue?: number })
      return NextResponse.json({ item: k }, { status: 201 })
    }
    if (body.kind === 'timeseries') {
      const t = recordTimeseriesPoint(store, body.data as { metric: AnalyticsMetric; period: AnalyticsPeriod; bucket: string; value: number })
      return NextResponse.json({ item: t }, { status: 201 })
    }
    if (body.kind === 'channel') {
      const c = recordChannelBreakdown(store, body.data as { channel: AnalyticsChannel; sessions: number; orders: number; revenue: number })
      return NextResponse.json({ item: c }, { status: 201 })
    }
    if (body.kind === 'device') {
      const d = recordDeviceBreakdown(store, body.data as { device: AnalyticsDevice; sessions: number; orders: number; bounceRate: number })
      return NextResponse.json({ item: d }, { status: 201 })
    }
    if (body.kind === 'funnel') {
      const f = recordFunnelStep(store, body.data as { goal: AnalyticsGoal; stepNumber: number; stepLabel: string; visitors: number })
      return NextResponse.json({ item: f }, { status: 201 })
    }
    return NextResponse.json({ error: { code: 'invalid_kind', message: `Unknown kind: ${(body as { kind: string }).kind}`, statusCode: 400 } }, { status: 400 })
  } catch (err) {
    const e = normalizeAnalyticsError(err)
    return NextResponse.json({ error: e }, { status: e.statusCode })
  }
}
