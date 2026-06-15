import type { CSSProperties, ReactNode } from 'react'

export type Tone = 'success' | 'info' | 'warning' | 'danger' | 'neutral'

const styleMap: Record<Tone, CSSProperties> = {
  success: { backgroundColor: 'var(--color-success-bg, #e6f4ea)', color: 'var(--color-success, #137333)', border: '1px solid var(--color-success-border, #a4d4b4)' },
  info: { backgroundColor: 'var(--color-info-bg, #e8f0fe)', color: 'var(--color-info, #1967d2)', border: '1px solid var(--color-info-border, #a8c7fa)' },
  warning: { backgroundColor: 'var(--color-warning-bg, #fef7e0)', color: 'var(--color-warning, #b06000)', border: '1px solid var(--color-warning-border, #fdd663)' },
  danger: { backgroundColor: 'var(--color-danger-bg, #fce8e6)', color: 'var(--color-danger, #c5221f)', border: '1px solid var(--color-danger-border, #f5a398)' },
  neutral: { backgroundColor: 'var(--color-neutral-bg, #f1f3f4)', color: 'var(--color-neutral, #5f6368)', border: '1px solid var(--color-neutral-border, #dadce0)' },
}

export function ToneBadge({ label, tone, testId, children }: { label?: string; tone: Tone; testId?: string; children?: ReactNode }) {
  return (
    <span data-testid={testId ?? 'tone-badge'} data-tone={tone} style={{ display: 'inline-flex', alignItems: 'center', gap: 4, padding: '2px 8px', borderRadius: 999, fontSize: 12, fontWeight: 500, ...styleMap[tone] }}>
      {label ?? children}
    </span>
  )
}
