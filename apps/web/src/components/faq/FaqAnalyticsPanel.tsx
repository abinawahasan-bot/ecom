'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { FaqAnalyticsView } from './faq-types'

interface FaqAnalyticsPanelProps {
  analytics: FaqAnalyticsView
}

export function FaqAnalyticsPanel({ analytics }: FaqAnalyticsPanelProps): JSX.Element {
  return (
    <div className="flex flex-col gap-4" data-testid="faq-analytics-panel">
      <div className="rounded-md border border-stone-200 bg-white p-5">
        <div className="flex items-center gap-2">
          <h2 className="text-base font-semibold text-stone-900">FAQ Analytics</h2>
          <ToneBadge label={analytics.tone === 'success' ? 'Healthy' : analytics.tone === 'warning' ? 'Drafts' : 'Quiet'} tone={analytics.tone} />
        </div>
        <p className="mt-1 text-sm text-stone-600" data-testid="faq-analytics-summary">{analytics.summary}</p>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
        <Metric label="Total" value={analytics.totalItems.toLocaleString('en-US')} />
        <Metric label="Published" value={analytics.published.toLocaleString('en-US')} tone="success" />
        <Metric label="Draft" value={analytics.draft.toLocaleString('en-US')} tone="warning" />
        <Metric label="Archived" value={analytics.archived.toLocaleString('en-US')} tone="neutral" />
        <Metric label="Categories" value={analytics.totalCategories.toLocaleString('en-US')} tone="info" />
        <Metric label="Active Cats" value={analytics.activeCategories.toLocaleString('en-US')} tone="info" />
        <Metric label="Views" value={analytics.totalViews.toLocaleString('en-US')} tone="info" />
        <Metric label="Helpful" value={analytics.totalHelpful.toLocaleString('en-US')} tone="success" />
        <Metric label="Not Helpful" value={analytics.totalNotHelpful.toLocaleString('en-US')} tone="danger" />
        <Metric label="Helpful Rate" value={analytics.helpfulRateLabel} tone={analytics.helpfulRate >= 0.8 ? 'success' : 'warning'} />
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by views</h3>
          {analytics.topViewed.length === 0 ? <p className="mt-2 text-xs text-stone-500">No data</p> : (
            <ul className="mt-2 flex flex-col gap-1" data-testid="faq-top-viewed">
              {analytics.topViewed.map((i) => (
                <li key={i.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-stone-700">{i.question}</span>
                  <span className="font-mono text-stone-500">{i.viewCount.toLocaleString('en-US')}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="text-sm font-semibold text-stone-800">Top by helpful %</h3>
          {analytics.topHelpful.length === 0 ? <p className="mt-2 text-xs text-stone-500">No data</p> : (
            <ul className="mt-2 flex flex-col gap-1" data-testid="faq-top-helpful">
              {analytics.topHelpful.map((i) => (
                <li key={i.id} className="flex items-center justify-between text-xs">
                  <span className="truncate text-stone-700">{i.question}</span>
                  <span className="font-mono text-stone-500">{i.helpfulRateLabel}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold text-stone-800">By category</h3>
          <ul className="divide-y divide-stone-200" data-testid="faq-by-category">
            {analytics.byCategory.map((row) => (
              <li key={row.code} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-stone-700">{row.label}</span>
                <span className="font-mono text-xs text-stone-500">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-md border border-stone-200 bg-white p-4">
          <h3 className="mb-2 text-sm font-semibold text-stone-800">By locale</h3>
          <ul className="divide-y divide-stone-200" data-testid="faq-by-locale">
            {analytics.byLocale.map((row) => (
              <li key={row.locale} className="flex items-center justify-between py-1.5 text-sm">
                <span className="text-stone-700">{row.label}</span>
                <span className="font-mono text-xs text-stone-500">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
      {analytics.zeroResultSearches.length > 0 ? (
        <div className="rounded-md border border-amber-200 bg-amber-50 p-4">
          <h3 className="text-sm font-semibold text-amber-800">Zero-result searches</h3>
          <p className="mt-1 text-xs text-amber-700">These terms returned no results — consider adding FAQ entries.</p>
          <ul className="mt-2 flex flex-wrap gap-2" data-testid="faq-zero-results">
            {analytics.zeroResultSearches.map((z) => (
              <li key={z.term} className="rounded-md border border-amber-200 bg-white px-2 py-1 text-xs text-amber-800">{z.term} <span className="font-mono text-stone-500">×{z.count}</span></li>
            ))}
          </ul>
        </div>
      ) : null}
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
