'use client'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { inventoryClient, listAlertViews, listAuditViews, listSkuViews, listStockLevelViews, listTransferViews, listWarehouseViews, getInventoryStatsView } from './inventory-client-store'
import { InventoryTabBar } from './InventoryTabBar'
import { WarehouseList } from './WarehouseList'
import { WarehouseDetail } from './WarehouseDetail'
import { SkuList } from './SkuList'
import { SkuDetail } from './SkuDetail'
import { StockList } from './StockList'
import { TransferList } from './TransferList'
import { TransferDetail } from './TransferDetail'
import { AuditList } from './AuditList'
import { AuditDetail } from './AuditDetail'
import { AlertList } from './AlertList'
import { AlertDetail } from './AlertDetail'

type Tab = 'warehouses' | 'skus' | 'stock' | 'transfers' | 'audits' | 'alerts'

export function InventoryPage() {
  const [tab, setTab] = useState<Tab>('warehouses')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const s = inventoryClient.getState()
  const stats = getInventoryStatsView(inventoryClient)
  return (
    <section data-testid="inventory-page" style={{ display: 'grid', gap: 16 }}>
      <header style={{ display: 'flex', justifyContent: 'space-between' }}>
        <h1>Inventory</h1>
      </header>
      <div data-testid="inventory-summary" style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 }}>
        <Summary label="Warehouses" value={String(stats.totalWarehouses)} />
        <Summary label="SKUs" value={String(stats.totalSkus)} />
        <Summary label="Stock levels" value={String(stats.totalStockLevels)} />
        <Summary label="Active alerts" value={String(stats.activeAlerts)} />
      </div>
      <InventoryTabBar active={tab} onChange={setTab} />
      <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
        <input data-testid="inventory-search" placeholder="Search…" value={s.query} onChange={(e) => s.setQuery(e.target.value)} style={{ padding: 8, border: '1px solid #e5e7eb', borderRadius: 6, flex: 1 }} />
        {tab === 'warehouses' && <Button data-testid="inventory-create-warehouse" onClick={() => s.openCreateWarehouse()}>New warehouse</Button>}
        {tab === 'skus' && <Button data-testid="inventory-create-sku" onClick={() => s.openCreateSku()}>New SKU</Button>}
        {tab === 'transfers' && <Button data-testid="inventory-create-transfer" onClick={() => s.openCreateTransfer()}>New transfer</Button>}
        {tab === 'audits' && <Button data-testid="inventory-create-audit" onClick={() => s.openCreateAudit()}>New audit</Button>}
      </div>
      {tab === 'warehouses' && (
        <>
          <WarehouseList items={listWarehouseViews(inventoryClient)} onSelect={setSelectedId} />
          {selectedId && <WarehouseDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'skus' && (
        <>
          <SkuList items={listSkuViews(inventoryClient)} onSelect={setSelectedId} />
          {selectedId && <SkuDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'stock' && <StockList items={listStockLevelViews(inventoryClient)} />}
      {tab === 'transfers' && (
        <>
          <TransferList items={listTransferViews(inventoryClient)} onSelect={setSelectedId} />
          {selectedId && <TransferDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'audits' && (
        <>
          <AuditList items={listAuditViews(inventoryClient)} onSelect={setSelectedId} />
          {selectedId && <AuditDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
      {tab === 'alerts' && (
        <>
          <AlertList items={listAlertViews(inventoryClient)} onSelect={setSelectedId} />
          {selectedId && <AlertDetail id={selectedId} onClose={() => setSelectedId(null)} />}
        </>
      )}
    </section>
  )
}

function Summary({ label, value }: { label: string; value: string }) {
  return (
    <div data-testid={`summary-${label.toLowerCase().replace(' ', '-')}`} style={{ padding: 12, border: '1px solid #e5e7eb', borderRadius: 8, background: '#fff' }}>
      <div style={{ fontSize: 12, color: '#6b7280' }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700 }}>{value}</div>
    </div>
  )
}
