'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, listWarehouseViews } from './inventory-client-store'
import { WarehouseStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function WarehouseList({ items, onSelect }: { items: ReturnType<typeof listWarehouseViews>; onSelect: (id: string) => void }) {
  return (
    <table data-testid="warehouse-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Code</th>
          <th style={th}>Name</th>
          <th style={th}>Type</th>
          <th style={th}>Status</th>
          <th style={th}>City</th>
          <th style={th}>Utilization</th>
          <th style={th}>Updated</th>
          <th style={th}></th>
        </tr>
      </thead>
      <tbody>
        {items.map((w) => (
          <tr key={w.id} data-testid="warehouse-row" onClick={() => onSelect(w.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
            <td style={td}>{w.code}{w.isDefault ? ' ⭐' : ''}</td>
            <td style={td}>{w.name}</td>
            <td style={td}>{w.type.toUpperCase()}</td>
            <td style={td}><WarehouseStatusBadge status={w.status} /></td>
            <td style={td}>{w.city} ({w.countryCode})</td>
            <td style={td}>{w.utilization}%</td>
            <td style={td}>{formatTimestamp(inventoryClient.store.warehouses.get(w.id)?.updatedAt)}</td>
            <td style={td}><Button variant="secondary" data-testid="warehouse-view" onClick={(e) => { e.stopPropagation(); onSelect(w.id) }}>View</Button></td>
          </tr>
        ))}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
