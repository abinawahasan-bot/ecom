'use client'

import type { JSX } from 'react'
import { AnalyticsKpiCard } from './AnalyticsKpiCard'
import type { AnalyticsKpiView } from './analytics-types'

interface AnalyticsKpiGridProps { kpis: AnalyticsKpiView[] }

export function AnalyticsKpiGrid({ kpis }: AnalyticsKpiGridProps): JSX.Element {
  if (kpis.length === 0) {
    return <div className="rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-kpis">No KPIs</div>
  }
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-4" data-testid="analytics-kpi-grid">
      {kpis.map((k) => <AnalyticsKpiCard key={k.id} kpi={k} />)}
    </div>
  )
}
