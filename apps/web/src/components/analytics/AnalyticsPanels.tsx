'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { AnalyticsChannelView, AnalyticsDeviceView, AnalyticsFunnelStepView, AnalyticsSummary, AnalyticsTimeseriesView } from './analytics-types'

interface AnalyticsSummaryPanelProps { summary: AnalyticsSummary }

export function AnalyticsSummaryPanel({ summary }: AnalyticsSummaryPanelProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4" data-testid="analytics-summary-panel">
      <div className="rounded-md border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-stone-900">Storefront performance</h2>
          <ToneBadge label={summary.tone === 'success' ? 'On track' : summary.tone === 'info' ? 'Active' : 'Quiet'} tone={summary.tone} />
        </div>
        <p className="mt-1 text-sm text-stone-600" data-testid="analytics-summary">{summary.summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Metric label="Revenue" value={summary.formattedRevenue} tone="success" />
        <Metric label="Orders" value={summary.formattedOrders} tone="info" />
        <Metric label="Sessions" value={summary.formattedSessions} tone="info" />
        <Metric label="AOV" value={summary.formattedAov} tone="info" />
        <Metric label="CVR" value={summary.conversionRateLabel} tone={summary.overallConversionRate >= 0.02 ? 'success' : 'warning'} />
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

export function AnalyticsChannelTable({ channels }: { channels: AnalyticsChannelView[] }): JSX.Element {
  if (channels.length === 0) return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-channels">No channels</div>
  return (
    <div className="rounded-md border border-stone-200 bg-white" data-testid="analytics-channel-table">
      <div className="grid grid-cols-6 gap-2 border-b border-stone-200 px-4 py-2 text-xs font-medium uppercase tracking-wide text-stone-500">
        <span>Channel</span><span className="text-right">Sessions</span><span className="text-right">Orders</span><span className="text-right">Revenue</span><span className="text-right">CVR</span><span className="text-right">Share</span>
      </div>
      {channels.map((c) => (
        <div key={c.id} className="grid grid-cols-6 gap-2 border-b border-stone-100 px-4 py-2 text-sm" data-testid="analytics-channel-row" data-channel={c.channel}>
          <span className="text-stone-800">{c.channelLabel}</span>
          <span className="text-right font-mono text-xs text-stone-700">{c.formattedSessions}</span>
          <span className="text-right font-mono text-xs text-stone-700">{c.orders.toLocaleString('en-US')}</span>
          <span className="text-right font-mono text-xs text-stone-700">{c.formattedRevenue}</span>
          <span className="text-right font-mono text-xs text-stone-700">{c.conversionRateLabel}</span>
          <span className="text-right"><ToneBadge label={c.shareLabel} tone={c.shareOfRevenue >= 0.2 ? 'success' : c.shareOfRevenue >= 0.1 ? 'info' : 'neutral'} /></span>
        </div>
      ))}
    </div>
  )
}

export function AnalyticsDeviceTable({ devices }: { devices: AnalyticsDeviceView[] }): JSX.Element {
  if (devices.length === 0) return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-devices">No devices</div>
  return (
    <div className="rounded-md border border-stone-200 bg-white" data-testid="analytics-device-table">
      <div className="grid grid-cols-4 gap-2 border-b border-stone-200 px-4 py-2 text-xs font-medium uppercase tracking-wide text-stone-500">
        <span>Device</span><span className="text-right">Sessions</span><span className="text-right">Orders</span><span className="text-right">Bounce</span>
      </div>
      {devices.map((d) => (
        <div key={d.id} className="grid grid-cols-4 gap-2 border-b border-stone-100 px-4 py-2 text-sm" data-testid="analytics-device-row" data-device={d.device}>
          <span className="text-stone-800">{d.deviceLabel}</span>
          <span className="text-right font-mono text-xs text-stone-700">{d.formattedSessions}</span>
          <span className="text-right font-mono text-xs text-stone-700">{d.orders.toLocaleString('en-US')}</span>
          <span className="text-right"><ToneBadge label={d.bounceRateLabel} tone={d.bounceRate < 0.35 ? 'success' : d.bounceRate < 0.5 ? 'warning' : 'danger'} /></span>
        </div>
      ))}
    </div>
  )
}

export function AnalyticsFunnelPanel({ funnels }: { funnels: AnalyticsFunnelStepView[] }): JSX.Element {
  if (funnels.length === 0) return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-funnels">No funnel steps</div>
  return (
    <div className="flex flex-col gap-2" data-testid="analytics-funnel-panel">
      {funnels.map((f) => (
        <div key={f.id} className="flex items-center gap-3 rounded-md border border-stone-200 bg-white p-3" data-testid="analytics-funnel-step" data-step={f.stepNumber}>
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-stone-100 text-xs font-semibold text-stone-700">{f.stepNumber}</span>
          <div className="flex flex-1 flex-col gap-0.5">
            <span className="text-sm font-medium text-stone-800">{f.stepLabel}</span>
            <span className="text-[10px] text-stone-500">{f.goalLabel} · {f.formattedVisitors} visitors</span>
          </div>
          <div className="flex flex-col items-end gap-1">
            <span className="text-xs text-stone-500">Step CVR</span>
            <ToneBadge label={f.conversionRateLabel} tone={f.conversionRate >= 0.5 ? 'success' : f.conversionRate >= 0.2 ? 'info' : 'warning'} />
          </div>
          {f.dropoff > 0 ? <span className="text-xs text-rose-700">−{f.dropoffLabel}</span> : null}
        </div>
      ))}
    </div>
  )
}

export function AnalyticsTimeseriesTable({ timeseries }: { timeseries: AnalyticsTimeseriesView[] }): JSX.Element {
  if (timeseries.length === 0) return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-timeseries">No time series</div>
  return (
    <div className="rounded-md border border-stone-200 bg-white" data-testid="analytics-timeseries-table">
      <div className="grid grid-cols-4 gap-2 border-b border-stone-200 px-4 py-2 text-xs font-medium uppercase tracking-wide text-stone-500">
        <span>Bucket</span><span>Metric</span><span>Period</span><span className="text-right">Value</span>
      </div>
      {timeseries.slice(0, 30).map((t) => (
        <div key={t.id} className="grid grid-cols-4 gap-2 border-b border-stone-100 px-4 py-2 text-sm" data-testid="analytics-timeseries-row">
          <span className="font-mono text-xs text-stone-700">{t.bucket}</span>
          <span className="text-stone-800">{t.metricLabel}</span>
          <span className="text-xs text-stone-500">{t.periodLabel}</span>
          <span className="text-right font-mono text-xs text-stone-700">{t.formattedValue}</span>
        </div>
      ))}
    </div>
  )
}
