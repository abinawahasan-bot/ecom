'use client'
import { inventoryClient, listTransferViews } from './inventory-client-store'
import { TransferStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function TransferList({ items, onSelect }: { items: ReturnType<typeof listTransferViews>; onSelect: (id: string) => void }) {
  return (
    <table data-testid="transfer-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>Number</th>
          <th style={th}>From</th>
          <th style={th}>To</th>
          <th style={th}>Reason</th>
          <th style={th}>Units</th>
          <th style={th}>SKUs</th>
          <th style={th}>Status</th>
          <th style={th}>Created</th>
        </tr>
      </thead>
      <tbody>
        {items.map((t) => {
          const from = inventoryClient.store.warehouses.get(t.fromWarehouseId)
          const to = inventoryClient.store.warehouses.get(t.toWarehouseId)
          return (
            <tr key={t.id} data-testid="transfer-row" onClick={() => onSelect(t.id)} style={{ cursor: 'pointer', borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{t.transferNumber}</td>
              <td style={td}>{from?.code ?? t.fromWarehouseId}</td>
              <td style={td}>{to?.code ?? t.toWarehouseId}</td>
              <td style={td}>{t.reason}</td>
              <td style={td}>{t.totalUnits}</td>
              <td style={td}>{t.totalSkus}</td>
              <td style={td}><TransferStatusBadge status={t.status} /></td>
              <td style={td}>{formatTimestamp(t.createdAt)}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
