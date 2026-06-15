'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { AnalyticsKpiView } from './analytics-types'

interface AnalyticsKpiCardProps { kpi: AnalyticsKpiView }

export function AnalyticsKpiCard({ kpi }: AnalyticsKpiCardProps): JSX.Element {
  const arrow = kpi.direction === 'up' ? '↑' : kpi.direction === 'down' ? '↓' : '·'
  return (
    <div className="flex flex-col gap-2 rounded-md border border-stone-200 bg-white p-4" data-testid="analytics-kpi-card" data-metric={kpi.metric}>
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium uppercase tracking-wide text-stone-500">{kpi.metricLabel}</span>
        <ToneBadge label={kpi.changeLabel} tone={kpi.tone} testId="kpi-delta" />
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-semibold text-stone-900" data-testid="kpi-value">{kpi.formattedValue}</span>
        <span className="text-xs text-stone-500">{arrow}</span>
      </div>
      <div className="flex items-center justify-between text-[10px] text-stone-500">
        <span>vs {kpi.formattedPrevious} last {kpi.periodLabel.toLowerCase()}</span>
        <span>{kpi.direction}</span>
      </div>
    </div>
  )
}
