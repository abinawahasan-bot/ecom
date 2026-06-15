'use client'
import { inventoryClient } from './inventory-client-store'

export function InventoryTabBar({ active, onChange }: { active: 'warehouses' | 'skus' | 'stock' | 'transfers' | 'audits' | 'alerts'; onChange: (t: 'warehouses' | 'skus' | 'stock' | 'transfers' | 'audits' | 'alerts') => void }) {
  const tabs: { id: 'warehouses' | 'skus' | 'stock' | 'transfers' | 'audits' | 'alerts'; label: string }[] = [
    { id: 'warehouses', label: 'Warehouses' },
    { id: 'skus', label: 'SKUs' },
    { id: 'stock', label: 'Stock' },
    { id: 'transfers', label: 'Transfers' },
    { id: 'audits', label: 'Audits' },
    { id: 'alerts', label: 'Alerts' },
  ]
  return (
    <nav data-testid="inventory-tab-bar" style={{ display: 'flex', gap: 8, borderBottom: '1px solid #e5e7eb', marginBottom: 16 }}>
      {tabs.map((t) => (
        <button
          key={t.id}
          type="button"
          data-testid={`inventory-tab-${t.id}`}
          data-active={active === t.id}
          onClick={() => { onChange(t.id); inventoryClient.getState().reset() }}
          style={{
            padding: '8px 16px',
            border: 'none',
            background: 'transparent',
            borderBottom: active === t.id ? '2px solid #1e40af' : '2px solid transparent',
            color: active === t.id ? '#1e40af' : '#374151',
            fontWeight: active === t.id ? 600 : 400,
            cursor: 'pointer',
          }}
        >
          {t.label}
        </button>
      ))}
    </nav>
  )
}
