'use client'
import { inventoryClient, listSkuViews } from './inventory-client-store'
import { SkuStatusBadge } from './InventoryStatusBadge'
import { formatCurrency, formatTimestamp } from './inventory-ui-helpers'

export function SkuList({ items, onSelect }: { items: ReturnType<typeof listSkuViews>; onSelect: (id: string) => void }) {
  return (
    <table data-testid="sku-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Code</th>
          <th style={th}>Product</th>
          <th style={th}>Variant</th>
          <th style={th}>Status</th>
          <th style={th}>Price</th>
          <th style={th}>Reorder</th>
          <th style={th}>Hazmat</th>
          <th style={th}>Updated</th>
        </tr>
      </thead>
      <tbody>
        {items.map((k) => (
          <tr key={k.id} data-testid="sku-row" onClick={() => onSelect(k.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
            <td style={td}>{k.code}</td>
            <td style={td}>{k.productName}</td>
            <td style={td}>{k.variantName}</td>
            <td style={td}><SkuStatusBadge status={k.status} /></td>
            <td style={td}>{formatCurrency(k.price, k.priceCurrency)}</td>
            <td style={td}>{k.reorderPoint}</td>
            <td style={td}>{k.hazmat ? '⚠️' : k.temperatureControlled ? '❄️' : '—'}</td>
            <td style={td}>{formatTimestamp(inventoryClient.store.skus.get(k.id)?.updatedAt)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
