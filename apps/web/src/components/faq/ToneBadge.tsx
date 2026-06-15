'use client'

import type { JSX } from 'react'

export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

const toneBg: Record<Tone, string> = {
  success: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  info: 'bg-sky-100 text-sky-800 border-sky-200',
  warning: 'bg-amber-100 text-amber-800 border-amber-200',
  danger: 'bg-rose-100 text-rose-800 border-rose-200',
  neutral: 'bg-stone-100 text-stone-800 border-stone-200',
}

const dotBg: Record<Tone, string> = {
  success: 'bg-emerald-500',
  info: 'bg-sky-500',
  warning: 'bg-amber-500',
  danger: 'bg-rose-500',
  neutral: 'bg-stone-400',
}

interface ToneBadgeProps {
  label: string
  tone: Tone
  testId?: string
}

export function ToneBadge({ label, tone, testId }: ToneBadgeProps): JSX.Element {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs font-medium ${toneBg[tone]}`}
      data-testid={testId}
      data-tone={tone}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${dotBg[tone]}`} aria-hidden />
      {label}
    </span>
  )
}
