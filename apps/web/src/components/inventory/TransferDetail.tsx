'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, transitionTransferAction, receiveTransferLineAction } from './inventory-client-store'
import { TransferStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function TransferDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const t = inventoryClient.store.transfers.get(id)
  if (!t) return null
  return (
    <aside data-testid="transfer-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{t.transferNumber}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="transfer-detail-close">Close</Button>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Status</dt><dd><TransferStatusBadge status={t.status} /></dd>
        <dt>Reason</dt><dd>{t.reason}</dd>
        <dt>Total units</dt><dd>{t.totalUnits}</dd>
        <dt>SKUs</dt><dd>{t.totalSkus}</dd>
        <dt>Carrier</dt><dd>{t.carrier ?? '—'}</dd>
        <dt>Tracking</dt><dd>{t.trackingNumber ?? '—'}</dd>
        <dt>Created by</dt><dd>{t.createdBy}</dd>
        <dt>Created</dt><dd>{formatTimestamp(t.createdAt)}</dd>
        <dt>Shipped</dt><dd>{formatTimestamp(t.shippedAt)}</dd>
        <dt>Received</dt><dd>{formatTimestamp(t.receivedAt)}</dd>
      </dl>
      <h3 style={{ marginTop: 16 }}>Lines</h3>
      <table style={{ width: '100%', fontSize: 14, borderCollapse: 'collapse' }}>
        <thead><tr><th style={th}>SKU</th><th style={th}>Qty</th><th style={th}>Shipped</th><th style={th}>Received</th></tr></thead>
        <tbody>
          {t.lines.map((l) => (
            <tr key={l.id} data-testid="transfer-line-row">
              <td style={td}>{l.skuCode}</td>
              <td style={td}>{l.quantity}</td>
              <td style={td}>{l.shippedQuantity}</td>
              <td style={td}>{l.receivedQuantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {t.status === 'draft' && <Button data-testid="transfer-submit" onClick={() => transitionTransferAction(inventoryClient, id, 'pending')}>Submit</Button>}
        {t.status === 'pending' && <Button data-testid="transfer-ship" onClick={() => transitionTransferAction(inventoryClient, id, 'in_transit')}>Ship</Button>}
        {t.status === 'in_transit' && <Button data-testid="transfer-receive" onClick={() => t.lines.forEach((l) => receiveTransferLineAction(inventoryClient, id, l.id, l.quantity))}>Receive all</Button>}
        {(t.status === 'draft' || t.status === 'pending') && <Button variant="danger" data-testid="transfer-cancel" onClick={() => transitionTransferAction(inventoryClient, id, 'cancelled')}>Cancel</Button>}
      </div>
    </aside>
  )
}

const th: React.CSSProperties = { textAlign: 'left', padding: 8, borderBottom: '1px solid #e5e7eb', fontSize: 12, color: '#6b7280' }
const td: React.CSSProperties = { padding: 8, fontSize: 14 }
