'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, transitionAuditAction, addAuditLineAction } from './inventory-client-store'
import { AuditStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function AuditDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const a = inventoryClient.store.audits.get(id)
  if (!a) return null
  const lines = Array.from(inventoryClient.store.auditLines.values()).filter((l) => l.auditId === id)
  return (
    <aside data-testid="audit-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{a.auditNumber}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="audit-detail-close">Close</Button>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Status</dt><dd><AuditStatusBadge status={a.status} /></dd>
        <dt>Type</dt><dd>{a.type}</dd>
        <dt>Scheduled</dt><dd>{formatTimestamp(a.scheduledAt)}</dd>
        <dt>Started</dt><dd>{formatTimestamp(a.startedAt)}</dd>
        <dt>Completed</dt><dd>{formatTimestamp(a.completedAt)}</dd>
        <dt>Total SKUs</dt><dd>{a.totalSkus}</dd>
        <dt>Discrepancies</dt><dd>{a.totalDiscrepancies}</dd>
        <dt>Variance</dt><dd>{a.totalVariance}</dd>
      </dl>
      <h3 style={{ marginTop: 16 }}>Lines ({lines.length})</h3>
      <ul data-testid="audit-lines">
        {lines.map((l) => (
          <li key={l.id}>{l.skuCode}: expected {l.expectedQuantity} / counted {l.countedQuantity} (variance {l.variance})</li>
        ))}
      </ul>
      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {a.status === 'planned' && <Button data-testid="audit-start" onClick={() => transitionAuditAction(inventoryClient, id, 'in_progress')}>Start</Button>}
        {a.status === 'in_progress' && <Button data-testid="audit-complete" onClick={() => transitionAuditAction(inventoryClient, id, 'completed')}>Complete</Button>}
        {a.status === 'in_progress' && <Button variant="secondary" data-testid="audit-hold" onClick={() => transitionAuditAction(inventoryClient, id, 'on_hold')}>Hold</Button>}
        {(a.status === 'planned' || a.status === 'in_progress' || a.status === 'on_hold') && <Button variant="danger" data-testid="audit-cancel" onClick={() => transitionAuditAction(inventoryClient, id, 'cancelled')}>Cancel</Button>}
        {a.status === 'in_progress' && (
          <select
            data-testid="audit-add-sku"
            value=""
            onChange={(e) => { if (e.target.value) addAuditLineAction(inventoryClient, id, e.target.value) }}
            style={{ padding: 8 }}
          >
            <option value="">+ Add SKU line</option>
            {Array.from(inventoryClient.store.skus.values()).map((k) => <option key={k.id} value={k.id}>{k.code} — {k.productName}</option>)}
          </select>
        )}
      </div>
    </aside>
  )
}
