import type { Tone } from './ToneBadge'

export interface OrderTabDef { key: 'overview' | 'timeline' | 'items' | 'addresses'; label: string; description: string; badge?: number; tone: Tone }

export function OrdersTabBar({ active, onChange, tabs }: { active: OrderTabDef['key']; onChange: (k: OrderTabDef['key']) => void; tabs: OrderTabDef[] }) {
  return (
    <div data-testid="orders-tab-bar" style={{ display: 'flex', gap: 4, borderBottom: '1px solid var(--color-border, #e5e7eb)' }}>
      {tabs.map((t) => (
        <button
          key={t.key}
          type="button"
          onClick={() => onChange(t.key)}
          data-testid={`tab-${t.key}`}
          data-active={t.key === active}
          style={{
            padding: '8px 12px', border: 'none', background: 'transparent', cursor: 'pointer',
            borderBottom: t.key === active ? '2px solid var(--color-primary, #1967d2)' : '2px solid transparent',
            color: t.key === active ? 'var(--color-primary, #1967d2)' : 'var(--color-text, #202124)',
            fontWeight: t.key === active ? 600 : 400,
          }}
        >
          {t.label}{t.badge !== undefined ? ` (${t.badge})` : ''}
        </button>
      ))}
    </div>
  )
}
