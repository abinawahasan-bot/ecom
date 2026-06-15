'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, acknowledgeAlertAction, markAlertOrderedAction, resolveAlertAction, ignoreAlertAction } from './inventory-client-store'
import { AlertSeverityBadge, AlertStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function AlertDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const a = inventoryClient.store.alerts.get(id)
  if (!a) return null
  return (
    <aside data-testid="alert-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{a.type}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="alert-detail-close">Close</Button>
      </header>
      <p data-testid="alert-message" style={{ fontSize: 14, marginBottom: 12 }}>{a.message}</p>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Severity</dt><dd><AlertSeverityBadge severity={a.severity} /></dd>
        <dt>Status</dt><dd><AlertStatusBadge status={a.status} /></dd>
        <dt>Current</dt><dd>{a.currentQuantity}</dd>
        <dt>Threshold</dt><dd>{a.threshold}</dd>
        <dt>Triggered</dt><dd>{formatTimestamp(a.triggeredAt)}</dd>
        <dt>Acknowledged</dt><dd>{formatTimestamp(a.acknowledgedAt)} by {a.acknowledgedBy ?? '—'}</dd>
        <dt>Ordered</dt><dd>{a.orderedQuantity ?? '—'} · {a.orderReference ?? '—'}</dd>
        <dt>Resolved</dt><dd>{formatTimestamp(a.resolvedAt)} · {a.resolutionNotes ?? '—'}</dd>
      </dl>
      <div style={{ display: 'flex', gap: 8, marginTop: 16, flexWrap: 'wrap' }}>
        {a.status === 'active' && <Button data-testid="alert-acknowledge" onClick={() => acknowledgeAlertAction(inventoryClient, id, 'admin')}>Acknowledge</Button>}
        {a.status === 'acknowledged' && <Button data-testid="alert-mark-ordered" onClick={() => markAlertOrderedAction(inventoryClient, id, 50, 'PO-' + Date.now())}>Mark ordered</Button>}
        {(a.status === 'active' || a.status === 'acknowledged' || a.status === 'ordered') && <Button data-testid="alert-resolve" onClick={() => resolveAlertAction(inventoryClient, id, 'admin', 'restocked')}>Resolve</Button>}
        {(a.status === 'active' || a.status === 'acknowledged') && <Button variant="secondary" data-testid="alert-ignore" onClick={() => ignoreAlertAction(inventoryClient, id, 'admin', 'no action needed')}>Ignore</Button>}
      </div>
    </aside>
  )
}
