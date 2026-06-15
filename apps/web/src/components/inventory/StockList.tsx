'use client'
import { inventoryClient, listStockLevelViews } from './inventory-client-store'
import { StockHealthBadge } from './StockHealthBadge'

export function StockList({ items }: { items: ReturnType<typeof listStockLevelViews> }) {
  return (
    <table data-testid="stock-list" style={{ width: '100%', borderCollapse: 'collapse' }}>
      <thead>
        <tr>
          <th style={th}>SKU</th>
          <th style={th}>Warehouse</th>
          <th style={th}>On hand</th>
          <th style={th}>Reserved</th>
          <th style={th}>Available</th>
          <th style={th}>Health</th>
        </tr>
      </thead>
      <tbody>
        {items.map((l) => {
          const sku = inventoryClient.store.skus.get(l.skuId)
          const wh = inventoryClient.store.warehouses.get(l.warehouseId)
          return (
            <tr key={l.id} data-testid="stock-row" style={{ borderBottom: '1px solid #f3f4f6' }}>
              <td style={td}>{sku?.code ?? l.skuId}</td>
              <td style={td}>{wh?.code ?? l.warehouseId}</td>
              <td style={td}>{l.onHand}</td>
              <td style={td}>{l.reserved}</td>
              <td style={td}>{l.available}</td>
              <td style={td}><StockHealthBadge available={l.available} reorderPoint={l.reorderPoint} safetyStock={l.safetyStock} /></td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
