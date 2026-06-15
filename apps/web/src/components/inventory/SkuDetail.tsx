'use client'
import { Button } from '@/components/ui/button'
import { inventoryClient, deleteSkuAction } from './inventory-client-store'
import { SkuStatusBadge } from './InventoryStatusBadge'
import { formatCurrency, formatTimestamp } from './inventory-ui-helpers'

export function SkuDetail({ id, onClose }: { id: string; onClose: () => void }) {
  const k = inventoryClient.store.skus.get(id)
  if (!k) return null
  return (
    <aside data-testid="sku-detail" style={{ padding: 16, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <header style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <h2>{k.code}</h2>
        <Button variant="secondary" onClick={onClose} data-testid="sku-detail-close">Close</Button>
      </header>
      <dl style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8, fontSize: 14 }}>
        <dt>Status</dt><dd><SkuStatusBadge status={k.status} /></dd>
        <dt>Product</dt><dd>{k.productName}</dd>
        <dt>Variant</dt><dd>{k.variantName}</dd>
        <dt>Barcode</dt><dd>{k.barcode}</dd>
        <dt>Cost</dt><dd>{formatCurrency(k.cost, k.costCurrency)}</dd>
        <dt>Price</dt><dd>{formatCurrency(k.price, k.priceCurrency)}</dd>
        <dt>Reorder</dt><dd>{k.reorderPoint}</dd>
        <dt>Safety</dt><dd>{k.safetyStock}</dd>
        <dt>Max</dt><dd>{k.maxStock}</dd>
        <dt>MOQ / Max order</dt><dd>{k.minOrderQty} / {k.maxOrderQty}</dd>
        <dt>Tax category</dt><dd>{k.taxCategory}</dd>
        <dt>Country</dt><dd>{k.countryOfOrigin}</dd>
        <dt>HS code</dt><dd>{k.hsCode || '—'}</dd>
        <dt>Hazmat</dt><dd>{k.hazmat ? 'Yes' : 'No'}</dd>
        <dt>Cold chain</dt><dd>{k.temperatureControlled ? 'Yes' : 'No'}</dd>
        <dt>Updated</dt><dd>{formatTimestamp(k.updatedAt)}</dd>
      </dl>
      <div style={{ display: 'flex', gap: 8, marginTop: 16 }}>
        <Button variant="danger" data-testid="sku-delete" onClick={() => { deleteSkuAction(inventoryClient, id); onClose() }}>Delete SKU</Button>
      </div>
    </aside>
  )
}
