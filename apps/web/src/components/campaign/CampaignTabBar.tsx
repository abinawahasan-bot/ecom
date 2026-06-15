'use client'

import type { JSX } from 'react'

export type CampaignTabKey = 'list' | 'analytics' | 'detail'

export interface CampaignTabDescriptor {
  key: CampaignTabKey
  label: string
  description: string
  badge: number
}

interface CampaignTabBarProps {
  active: CampaignTabKey
  onChange: (tab: CampaignTabKey) => void
  tabs: CampaignTabDescriptor[]
}

export function CampaignTabBar({ active, onChange, tabs }: CampaignTabBarProps): JSX.Element {
  return (
    <nav className="flex flex-wrap items-center gap-2 border-b border-stone-200 bg-white px-4 py-3" aria-label="Campaign sections" data-testid="campaign-tab-bar">
      {tabs.map((t) => {
        const isActive = t.key === active
        return (
          <button
            key={t.key}
            type="button"
            onClick={() => onChange(t.key)}
            aria-current={isActive ? 'page' : undefined}
            data-active={isActive}
            data-testid={`tab-${t.key}`}
            className={`group flex flex-col items-start gap-0.5 rounded-md border px-3 py-2 text-left transition-colors ${isActive ? 'border-stone-900 bg-stone-900 text-white' : 'border-stone-200 bg-white text-stone-700 hover:border-stone-400'}`}
          >
            <span className="flex items-center gap-2 text-sm font-medium">
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${isActive ? 'bg-white/20 text-white' : 'bg-stone-100 text-stone-600'}`}>{t.badge}</span>
            </span>
            <span className={`text-xs ${isActive ? 'text-white/70' : 'text-stone-500'}`}>{t.description}</span>
          </button>
        )
      })}
    </nav>
  )
}
