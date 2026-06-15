'use client'

import type { JSX } from 'react'
import type { RecommendationTab } from './recommendation-types'
import type { RecommendationSlotSummary } from './recommendation-types'

interface RecommendationTabBarProps {
  active: RecommendationTab
  onChange: (tab: RecommendationTab) => void
  tabs: Array<{ id: RecommendationTab; label: string; summary: RecommendationSlotSummary }>
}

export function RecommendationTabBar({ active, onChange, tabs }: RecommendationTabBarProps): JSX.Element {
  return (
    <nav className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-white px-4 py-3" aria-label="Recommendation sections">
      {tabs.map((t) => {
        const isActive = t.id === active
        return (
          <button
            key={t.id}
            type="button"
            onClick={() => onChange(t.id)}
            aria-current={isActive ? 'page' : undefined}
            data-active={isActive}
            data-tab={t.id}
            className={`group flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors ${
              isActive ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'
            }`}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${isActive ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'}`}>{t.summary.count}</span>
            </span>
            <span className={`text-xs ${isActive ? 'text-white/70' : 'text-stone-500'}`}>{t.summary.label}</span>
          </button>
        )
      })}
    </nav>
  )
}
