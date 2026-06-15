'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { CampaignAnalyticsView } from './campaign-types'

interface CampaignAnalyticsPanelProps {
  analytics: CampaignAnalyticsView
}

export function CampaignAnalyticsPanel({ analytics }: CampaignAnalyticsPanelProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4" data-testid="campaign-analytics-panel">
      <div className="rounded-md border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-stone-900">Campaign Analytics</h2>
          <ToneBadge label={analytics.tone === 'success' ? 'Live' : analytics.tone === 'warning' ? 'Paused' : 'Quiet'} tone={analytics.tone} />
        </div>
        <p className="mt-1 text-sm text-stone-600" data-testid="campaign-analytics-summary">{analytics.summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total" value={analytics.total.toLocaleString('en-US')} />
        <Metric label="Active" value={analytics.active.toLocaleString('en-US')} tone="success" />
        <Metric label="Scheduled" value={analytics.scheduled.toLocaleString('en-US')} tone="info" />
        <Metric label="Planning" value={analytics.planning.toLocaleString('en-US')} tone="warning" />
        <Metric label="Paused" value={analytics.paused.toLocaleString('en-US')} tone="warning" />
        <Metric label="Completed" value={analytics.completed.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Cancelled" value={analytics.cancelled.toLocaleString('en-US')} tone="danger" />
        <Metric label="Archived" value={analytics.archived.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Budget" value={`$${(analytics.totalBudget / 100).toLocaleString('en-US')}`} tone="info" />
        <Metric label="Spent" value={`$${(analytics.totalSpent / 100).toLocaleString('en-US')}`} />
        <Metric label="Revenue" value={`$${(analytics.totalRevenue / 100).toLocaleString('en-US')}`} tone="success" />
        <Metric label="Conversions" value={analytics.totalConversions.toLocaleString('en-US')} tone="success" />
        <Metric label="Impressions" value={analytics.totalImpressions.toLocaleString('en-US')} tone="info" />
        <Metric label="Clicks" value={analytics.totalClicks.toLocaleString('en-US')} />
        <Metric label="CTR" value={analytics.ctrLabel} tone="info" />
        <Metric label="Conv. Rate" value={analytics.conversionRateLabel} tone="info" />
        <Metric label="CPA" value={analytics.cpaLabel} />
        <Metric label="ROI" value={analytics.roiLabel} tone={analytics.totalSpent > 0 && analytics.totalRevenue >= analytics.totalSpent ? 'success' : 'warning'} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by revenue</h3>
          {analytics.topByRevenue !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="campaign-top-by-revenue">
              <span className="text-sm font-medium text-stone-900">{analytics.topByRevenue.name}</span>
              <span className="text-xs text-stone-500">{analytics.topByRevenue.channelLabel} · {analytics.topByRevenue.revenueLabel}</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No data</p>}
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by ROI</h3>
          {analytics.topByRoi !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="campaign-top-by-roi">
              <span className="text-sm font-medium text-stone-900">{analytics.topByRoi.name}</span>
              <span className="text-xs text-stone-500">{analytics.topByRoi.channelLabel} · ROI {analytics.topByRoi.computed.roiLabel}</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No data</p>}
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by conversions</h3>
          {analytics.topByConversions !== null ? (
            <div className="mt-2 flex flex-col gap-1" data-testid="campaign-top-by-conversions">
              <span className="text-sm font-medium text-stone-900">{analytics.topByConversions.name}</span>
              <span className="text-xs text-stone-500">{analytics.topByConversions.channelLabel} · {analytics.topByConversions.kpis.conversions.toLocaleString('en-US')}</span>
            </div>
          ) : <p className="mt-2 text-xs text-stone-500">No data</p>}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold text-stone-800">By channel</h3>
          <ul className="divide-y divide-stone-200" data-testid="campaign-by-channel">
            {analytics.byChannel.map((row) => (
              <li key={row.channel} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-stone-700">{row.label}</span>
                <span className="font-mono text-xs text-stone-500">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold text-stone-800">By goal</h3>
          <ul className="divide-y divide-stone-200" data-testid="campaign-by-goal">
            {analytics.byGoal.map((row) => (
              <li key={row.goal} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-stone-700">{row.label}</span>
                <span className="font-mono text-xs text-stone-500">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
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
