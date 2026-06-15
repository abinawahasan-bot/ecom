'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, setWarehouseStatusAction, deleteWarehouseAction } from './inventory-client-store'
import { WarehouseStatusBadge } from './InventoryStatusBadge'
import { formatTimestamp } from './inventory-ui-helpers'

export function WarehouseDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const w = inventoryClient.store.warehouses.get(id)
  if (!w) return null
  const onHandTotal = Array.from(inventoryClient.store.stockLevels.values()).filter((l) => l.warehouseId === id).reduce((a, b) => a + b.onHand, 0)
  return (
    <aside data-testid="warehouse-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{w.code} — {w.name}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="warehouse-detail-close">Close</Button>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Status</dt><dd><WarehouseStatusBadge status={w.status} /></dd>
        <dt>Type</dt><dd>{w.type.toUpperCase()}</dd>
        <dt>Default</dt><dd>{w.isDefault ? 'Yes' : 'No'}</dd>
        <dt>Capacity</dt><dd>{w.capacityUsed}/{w.capacityUnits} ({w.capacityUnits ? Math.round((w.capacityUsed / w.capacityUnits) * 100) : 0}%)</dd>
        <dt>City</dt><dd>{w.address.city}, {w.address.countryCode}</dd>
        <dt>Contact</dt><dd>{w.contact.name} · {w.contact.email}</dd>
        <dt>Lead time</dt><dd>{w.fulfillmentLeadTimeDays} days</dd>
        <dt>Cutoff</dt><dd>{w.cutoffTime}</dd>
        <dt>Capabilities</dt><dd>{[w.supportsReturns && 'Returns', w.supportsHazmat && 'Hazmat', w.supportsColdChain && 'Cold chain'].filter(Boolean).join(', ') || 'Standard'}</dd>
        <dt>Total on hand</dt><dd>{onHandTotal}</dd>
        <dt>Created</dt><dd>{formatTimestamp(w.createdAt)}</dd>
        <dt>Updated</dt><dd>{formatTimestamp(w.updatedAt)}</dd>
      </dl>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Button data-testid="warehouse-activate" onClick={() => setWarehouseStatusAction(inventoryClient, id, 'active')}>Activate</Button>
        <Button variant="secondary" data-testid="warehouse-deactivate" onClick={() => setWarehouseStatusAction(inventoryClient, id, 'inactive')}>Deactivate</Button>
        <Button variant="secondary" data-testid="warehouse-maintenance" onClick={() => setWarehouseStatusAction(inventoryClient, id, 'maintenance')}>Maintenance</Button>
        <Button variant="danger" data-testid="warehouse-delete" onClick={() => deleteWarehouseAction(inventoryClient, id)}>Delete</Button>
      </div>
    </aside>
  )
}
