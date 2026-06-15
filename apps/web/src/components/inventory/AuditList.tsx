'use client'
import { inventoryClient, listAuditViews } from './inventory-client-store'
import { AuditStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function AuditList({ items, onSelect }: { items: ReturnType<typeof listAuditViews>; onSelect: (id: string) => void }) {
  return (
    <table data-testid="audit-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Number</th>
          <th style={th}>Warehouse</th>
          <th style={th}>Type</th>
          <th style={th}>Status</th>
          <th style={th}>Scheduled</th>
          <th style={th}>Discrepancies</th>
          <th style={th}>Variance</th>
        </tr>
      </thead>
      <tbody>
        {items.map((a) => {
          const wh = inventoryClient.store.warehouses.get(a.warehouseId)
          return (
            <tr key={a.id} data-testid="audit-row" onClick={() => onSelect(a.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{a.auditNumber}</td>
              <td style={td}>{wh?.code ?? a.warehouseId}</td>
              <td style={td}>{a.type}</td>
              <td style={td}><AuditStatusBadge status={a.status} /></td>
              <td style={td}>{formatTimestamp(a.scheduledAt)}</td>
              <td style={td}>{a.totalDiscrepancies}</td>
              <td style={td}>{a.totalVariance}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
