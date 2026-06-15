'use client'
import { inventoryClient, listAlertViews } from './inventory-client-store'
import { AlertSeverityBadge, AlertStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function AlertList({ items, onSelect }: { items: ReturnType<typeof listAlertViews>; onSelect: (id: string) => void }) {
  return (
    <table data-testid="alert-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Type</th>
          <th style={th}>SKU</th>
          <th style={th}>Warehouse</th>
          <th style={th}>Severity</th>
          <th style={th}>Status</th>
          <th style={th}>Current</th>
          <th style={th}>Threshold</th>
          <th style={th}>Triggered</th>
        </tr>
      </thead>
      <tbody>
        {items.map((a) => {
          const sku = inventoryClient.store.skus.get(a.skuId)
          const wh = inventoryClient.store.warehouses.get(a.warehouseId)
          return (
            <tr key={a.id} data-testid="alert-row" onClick={() => onSelect(a.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{a.type}</td>
              <td style={td}>{sku?.code ?? a.skuId}</td>
              <td style={td}>{wh?.code ?? a.warehouseId}</td>
              <td style={td}><AlertSeverityBadge severity={a.severity} /></td>
              <td style={td}><AlertStatusBadge status={a.status} /></td>
              <td style={td}>{a.currentQuantity}</td>
              <td style={td}>{a.threshold}</td>
              <td style={td}>{formatTimestamp(a.triggeredAt)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
