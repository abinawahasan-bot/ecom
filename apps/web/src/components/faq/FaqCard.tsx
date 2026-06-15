'use client'

import type { JSX } from 'react'
import { ToneBadge } from './ToneBadge'
import type { FaqItemView } from './faq-types'

interface FaqCardProps {
  item: FaqItemView
  selected: boolean
  onClick: (id: string) => void
}

export function FaqCard({ item, selected, onClick }: FaqCardProps): JSX.Element {
  return (
    <button
      type="button"
      onClick={() => onClick(item.id)}
      data-selected={selected}
      data-faq-id={item.id}
      className={`flex w-full flex-col gap-2 rounded-md border px-4 py-3 text-left transition-colors ${selected ? 'border-stone-900 bg-stone-50' : 'border-stone-200 bg-white hover:border-stone-400'}`}
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-xs text-stone-500">{item.questionNumber}</span>
        <ToneBadge label={item.statusLabel} tone={item.tone} />
        <span className="rounded-md bg-stone-100 px-2 py-0.5 text-[10px] text-stone-700">{item.categoryLabel}</span>
        {item.locales.length > 1 ? <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[10px] text-sky-700">{item.locales.length} locales</span> : null}
      </div>
      <span className="text-sm font-semibold text-stone-900" data-testid="faq-question">{item.question}</span>
      <span className="text-xs text-stone-500">{item.answerPreview}</span>
      <div className="flex items-center justify-between text-[10px] text-stone-500">
        <span>{item.viewCount.toLocaleString('en-US')} views</span>
        <span>
          {item.hasVotes ? `${item.helpfulCount} 👍 / ${item.notHelpfulCount} 👎 (${item.helpfulRateLabel})` : 'No votes yet'}
        </span>
      </div>
    </button>
  )
}
