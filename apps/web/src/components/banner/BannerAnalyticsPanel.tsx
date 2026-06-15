'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { BannerAnalyticsView } from './banner-types'

interface BannerAnalyticsPanelProps {
  analytics: BannerAnalyticsView
}

export function BannerAnalyticsPanel({ analytics }: BannerAnalyticsPanelProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4" data-testid="banner-analytics-panel">
      <div className="rounded-md border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-stone-900">Banner Analytics</h2>
          <ToneBadge label={analytics.tone === 'success' ? 'Live' : analytics.tone === 'warning' ? 'Paused' : 'Quiet'} tone={analytics.tone} />
        </div>
        <p className="mt-1 text-sm text-stone-600" data-testid="banner-analytics-summary">{analytics.summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total" value={analytics.total.toLocaleString('en-US')} />
        <Metric label="Active" value={analytics.active.toLocaleString('en-US')} tone="success" />
        <Metric label="Scheduled" value={analytics.scheduled.toLocaleString('en-US')} tone="info" />
        <Metric label="Paused" value={analytics.paused.toLocaleString('en-US')} tone="warning" />
        <Metric label="Expired" value={analytics.expired.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Archived" value={analytics.archived.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Drafts" value={analytics.draft.toLocaleString('en-US')} tone="warning" />
        <Metric label="Views" value={analytics.totalViews.toLocaleString('en-US')} tone="info" />
        <Metric label="Clicks" value={analytics.totalClicks.toLocaleString('en-US')} />
        <Metric label="Conversions" value={analytics.totalConversions.toLocaleString('en-US')} />
        <Metric label="CTR" value={analytics.ctrLabel} tone="success" />
        <Metric label="CVR" value={analytics.cvrLabel} tone="success" />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by views</h3>
          {analytics.topByViews !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="banner-top-by-views">
              <span className="text-sm font-medium text-stone-900">{analytics.topByViews.name}</span>
              <span className="text-xs text-stone-500">{analytics.topByViews.placementLabel} · {analytics.topByViews.viewCount.toLocaleString('en-US')} views</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No data</p>}
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by CTR</h3>
          {analytics.topByCtr !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="banner-top-by-ctr">
              <span className="text-sm font-medium text-stone-900">{analytics.topByCtr.name}</span>
              <span className="text-xs text-stone-500">{analytics.topByCtr.placementLabel} · CTR {analytics.topByCtr.ctrLabel}</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No data</p>}
        </div>
      </div>
      <div className="rounded-md border border-stone-200 bg-white p-4">
        <h3 className="mb-2 text-sm font-semibold text-stone-800">By placement</h3>
        <ul className="divide-y divide-stone-200" data-testid="banner-by-placement">
          {analytics.byPlacement.map((row) => (
            <li key={row.placement} className="flex items-center justify-between py-1.5 text-sm">
              <span className="text-stone-700">{row.label}</span>
              <span className="font-mono text-xs text-stone-500">{row.count}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function Metric({ label, value, tone }: { label: string; value: string; tone?: 'success' | 'info' | 'warning' | 'danger' | 'neutral' }): JSX.Element {
  return (
    <div className="rounded-md border border-stone-200 bg-white p-3">
      <span className="text-[10px] uppercase tracking-wide text-stone-500">{label}</span>
      <div className="mt-1 flex items-center gap-2">
        <span className="text-lg font-semibold text-stone-900">{value}</span>
        {tone !== undefined ? <ToneBadge label="" tone={tone} /> : null}
      </div>
    </div>
  )
}
