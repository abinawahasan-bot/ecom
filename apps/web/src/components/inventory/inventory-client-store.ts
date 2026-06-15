'use client'
import { create } from 'zustand'
import { createInventoryStore } from '@/lib/inventory/inventory-store'
import { acknowledgeAlert, addAuditLine, adjustStock, createAlertRule, createSku, createStockAudit, createStockTransfer, createWarehouse, deleteSku, deleteWarehouse, dispatchChannelForAlert, evaluateAndTrigger, getInventoryStats, ignoreAlert, markAlertOrdered, receiveTransferLine, releaseStock, reserveStock, resolveAlert, setWarehouseStatus, transitionAudit, transitionTransfer, updateSku, updateWarehouse, upsertStockLevel } from '@/lib/inventory/inventory-service'
import { computeStockHealth } from './inventory-ui-helpers'
import type { AlertSeverity, AlertStatus, CreateSkuInput, CreateStockAuditInput, CreateStockTransferInput, CreateWarehouseInput, InventoryAlert, InventoryStore, Sku, StockAudit, StockAuditStatus, StockLevel, StockTransfer, StockTransferStatus, Warehouse, WarehouseStatus } from '@/lib/inventory/inventory-types'

export interface SkuView {
  id: string
  code: string
  productName: string
  variantName: string
  status: Sku['status']
  cost: number
  costCurrency: string
  price: number
  priceCurrency: string
  reorderPoint: number
  safetyStock: number
  hazmat: boolean
  temperatureControlled: boolean
}

export interface WarehouseView {
  id: string
  code: string
  name: string
  type: Warehouse['type']
  status: WarehouseStatus
  isDefault: boolean
  capacityUnits: number
  capacityUsed: number
  utilization: number
  city: string
  countryCode: string
  supportsReturns: boolean
  supportsHazmat: boolean
  supportsColdChain: boolean
}

export interface StockLevelView {
  id: string
  skuId: string
  warehouseId: string
  onHand: number
  reserved: number
  committed: number
  inTransit: number
  available: number
  reorderPoint: number
  safetyStock: number
  healthTone: 'success' | 'warning' | 'danger'
  healthLabel: string
}

export interface TransferView {
  id: string
  transferNumber: string
  fromWarehouseId: string
  toWarehouseId: string
  reason: StockTransfer['reason']
  status: StockTransferStatus
  totalUnits: number
  totalSkus: number
  createdAt: string
  createdBy: string
}

export interface AuditView {
  id: string
  auditNumber: string
  warehouseId: string
  type: StockAudit['type']
  status: StockAuditStatus
  scheduledAt: string
  totalSkus: number
  totalDiscrepancies: number
  totalVariance: number
}

export interface AlertView {
  id: string
  skuId: string
  warehouseId: string
  type: InventoryAlert['type']
  severity: AlertSeverity
  status: AlertStatus
  message: string
  threshold: number
  currentQuantity: number
  triggeredAt: string
}

export interface InventoryState {
  query: string
  statusFilter: string
  warehouseFilter: string
  severityFilter: string
  selectedSkuId: string | null
  selectedWarehouseId: string | null
  selectedTransferId: string | null
  selectedAuditId: string | null
  selectedAlertId: string | null
  isCreateWarehouseOpen: boolean
  isCreateSkuOpen: boolean
  isCreateTransferOpen: boolean
  isCreateAuditOpen: boolean
  isAdjustOpen: boolean
  errorMessage: string | null
  successMessage: string | null
}

export interface InventoryActions {
  setQuery: (q: string) => void
  setStatusFilter: (s: string) => void
  setWarehouseFilter: (w: string) => void
  setSeverityFilter: (s: string) => void
  selectSku: (id: string | null) => void
  selectWarehouse: (id: string | null) => void
  selectTransfer: (id: string | null) => void
  selectAudit: (id: string | null) => void
  selectAlert: (id: string | null) => void
  openCreateWarehouse: () => void
  closeCreateWarehouse: () => void
  openCreateSku: () => void
  closeCreateSku: () => void
  openCreateTransfer: () => void
  closeCreateTransfer: () => void
  openCreateAudit: () => void
  closeCreateAudit: () => void
  openAdjust: () => void
  closeAdjust: () => void
  setError: (m: string | null) => void
  setSuccess: (m: string | null) => void
  reset: () => void
}

export type InventoryStoreShape = InventoryStore & { _skuView: Map<string, SkuView>; _whView: Map<string, WarehouseView>; _slView: Map<string, StockLevelView>; _trView: Map<string, TransferView>; _auView: Map<string, AuditView>; _alView: Map<string, AlertView> }

function toSkuView(k: Sku): SkuView {
  return { id: k.id, code: k.code, productName: k.productName, variantName: k.variantName, status: k.status, cost: k.cost, costCurrency: k.costCurrency, price: k.price, priceCurrency: k.priceCurrency, reorderPoint: k.reorderPoint, safetyStock: k.safetyStock, hazmat: k.hazmat, temperatureControlled: k.temperatureControlled }
}

function toWarehouseView(w: Warehouse): WarehouseView {
  const utilization = w.capacityUnits > 0 ? Math.round((w.capacityUsed / w.capacityUnits) * 100) : 0
  return { id: w.id, code: w.code, name: w.name, type: w.type, status: w.status, isDefault: w.isDefault, capacityUnits: w.capacityUnits, capacityUsed: w.capacityUsed, utilization, city: w.address.city, countryCode: w.address.countryCode, supportsReturns: w.supportsReturns, supportsHazmat: w.supportsHazmat, supportsColdChain: w.supportsColdChain }
}

function toStockLevelView(l: StockLevel): StockLevelView {
  const health = computeStockHealth(l.available, l.reorderPoint, l.safetyStock)
  return { id: l.id, skuId: l.skuId, warehouseId: l.warehouseId, onHand: l.onHand, reserved: l.reserved, committed: l.committed, inTransit: l.inTransit, available: l.available, reorderPoint: l.reorderPoint, safetyStock: l.safetyStock, healthTone: health.tone, healthLabel: health.label }
}

function toTransferView(t: StockTransfer): TransferView {
  return { id: t.id, transferNumber: t.transferNumber, fromWarehouseId: t.fromWarehouseId, toWarehouseId: t.toWarehouseId, reason: t.reason, status: t.status, totalUnits: t.totalUnits, totalSkus: t.totalSkus, createdAt: t.createdAt, createdBy: t.createdBy }
}

function toAuditView(a: StockAudit): AuditView {
  return { id: a.id, auditNumber: a.auditNumber, warehouseId: a.warehouseId, type: a.type, status: a.status, scheduledAt: a.scheduledAt, totalSkus: a.totalSkus, totalDiscrepancies: a.totalDiscrepancies, totalVariance: a.totalVariance }
}

function toAlertView(a: InventoryAlert): AlertView {
  return { id: a.id, skuId: a.skuId, warehouseId: a.warehouseId, type: a.type, severity: a.severity, status: a.status, message: a.message, threshold: a.threshold, currentQuantity: a.currentQuantity, triggeredAt: a.triggeredAt }
}

function rebuildViews(store: InventoryStoreShape): void {
  store._skuView.clear()
  store._whView.clear()
  store._slView.clear()
  store._trView.clear()
  store._auView.clear()
  store._alView.clear()
  for (const k of store.skus.values()) store._skuView.set(k.id, toSkuView(k))
  for (const w of store.warehouses.values()) store._whView.set(w.id, toWarehouseView(w))
  for (const l of store.stockLevels.values()) store._slView.set(l.id, toStockLevelView(l))
  for (const t of store.transfers.values()) store._trView.set(t.id, toTransferView(t))
  for (const a of store.audits.values()) store._auView.set(a.id, toAuditView(a))
  for (const al of store.alerts.values()) store._alView.set(al.id, toAlertView(al))
}

export interface InventoryClientStore {
  getState: () => InventoryState & InventoryActions
  setState: (partial: Partial<InventoryState>) => void
  subscribe: (listener: (s: InventoryState & InventoryActions, prev: InventoryState & InventoryActions) => void) => () => void
  store: InventoryStoreShape
}

export const createInventoryClientStore = (): InventoryClientStore => {
  const z = create<InventoryState & InventoryActions>((set) => ({
    query: '',
    statusFilter: 'all',
    warehouseFilter: 'all',
    severityFilter: 'all',
    selectedSkuId: null,
    selectedWarehouseId: null,
    selectedTransferId: null,
    selectedAuditId: null,
    selectedAlertId: null,
    isCreateWarehouseOpen: false,
    isCreateSkuOpen: false,
    isCreateTransferOpen: false,
    isCreateAuditOpen: false,
    isAdjustOpen: false,
    errorMessage: null,
    successMessage: null,
    setQuery: (query) => set({ query }),
    setStatusFilter: (statusFilter) => set({ statusFilter }),
    setWarehouseFilter: (warehouseFilter) => set({ warehouseFilter }),
    setSeverityFilter: (severityFilter) => set({ severityFilter }),
    selectSku: (selectedSkuId) => set({ selectedSkuId }),
    selectWarehouse: (selectedWarehouseId) => set({ selectedWarehouseId }),
    selectTransfer: (selectedTransferId) => set({ selectedTransferId }),
    selectAudit: (selectedAuditId) => set({ selectedAuditId }),
    selectAlert: (selectedAlertId) => set({ selectedAlertId }),
    openCreateWarehouse: () => set({ isCreateWarehouseOpen: true }),
    closeCreateWarehouse: () => set({ isCreateWarehouseOpen: false }),
    openCreateSku: () => set({ isCreateSkuOpen: true }),
    closeCreateSku: () => set({ isCreateSkuOpen: false }),
    openCreateTransfer: () => set({ isCreateTransferOpen: true }),
    closeCreateTransfer: () => set({ isCreateTransferOpen: false }),
    openCreateAudit: () => set({ isCreateAuditOpen: true }),
    closeCreateAudit: () => set({ isCreateAuditOpen: false }),
    openAdjust: () => set({ isAdjustOpen: true }),
    closeAdjust: () => set({ isAdjustOpen: false }),
    setError: (errorMessage) => set({ errorMessage }),
    setSuccess: (successMessage) => set({ successMessage }),
    reset: () => set({ query: '', statusFilter: 'all', warehouseFilter: 'all', severityFilter: 'all', selectedSkuId: null, selectedWarehouseId: null, selectedTransferId: null, selectedAuditId: null, selectedAlertId: null, isCreateWarehouseOpen: false, isCreateSkuOpen: false, isCreateTransferOpen: false, isCreateAuditOpen: false, isAdjustOpen: false, errorMessage: null, successMessage: null }),
  }))

  const store: InventoryStoreShape = { ...createInventoryStore(), _skuView: new Map(), _whView: new Map(), _slView: new Map(), _trView: new Map(), _auView: new Map(), _alView: new Map() }

  const client: InventoryClientStore = {
    getState: () => z.getState(),
    setState: (partial) => z.setState(partial as never),
    subscribe: (listener) => z.subscribe(listener as never),
    store,
  }
  return client
}

export const inventoryClient = createInventoryClientStore()

export function listSkuViews(client: InventoryClientStore): SkuView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._skuView.values())
  if (s.statusFilter !== 'all') items = items.filter((k) => k.status === s.statusFilter)
  if (s.query) {
    const q = s.query.toLowerCase()
    items = items.filter((k) => k.code.toLowerCase().includes(q) || k.productName.toLowerCase().includes(q))
  }
  return items.sort((a, b) => a.code.localeCompare(b.code))
}

export function listWarehouseViews(client: InventoryClientStore): WarehouseView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._whView.values())
  if (s.statusFilter !== 'all') items = items.filter((w) => w.status === s.statusFilter)
  if (s.query) {
    const q = s.query.toLowerCase()
    items = items.filter((w) => w.code.toLowerCase().includes(q) || w.name.toLowerCase().includes(q))
  }
  return items.sort((a, b) => a.code.localeCompare(b.code))
}

export function listStockLevelViews(client: InventoryClientStore): StockLevelView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._slView.values())
  if (s.warehouseFilter !== 'all') items = items.filter((l) => l.warehouseId === s.warehouseFilter)
  if (s.selectedSkuId) items = items.filter((l) => l.skuId === s.selectedSkuId)
  return items.sort((a, b) => a.warehouseId.localeCompare(b.warehouseId))
}

export function listTransferViews(client: InventoryClientStore): TransferView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._trView.values())
  if (s.warehouseFilter !== 'all') items = items.filter((t) => t.fromWarehouseId === s.warehouseFilter || t.toWarehouseId === s.warehouseFilter)
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export function listAuditViews(client: InventoryClientStore): AuditView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._auView.values())
  if (s.warehouseFilter !== 'all') items = items.filter((a) => a.warehouseId === s.warehouseFilter)
  return items.sort((a, b) => b.scheduledAt.localeCompare(a.scheduledAt))
}

export function listAlertViews(client: InventoryClientStore): AlertView[] {
  rebuildViews(client.store)
  const s = client.getState()
  let items = Array.from(client.store._alView.values())
  if (s.severityFilter !== 'all') items = items.filter((a) => a.severity === s.severityFilter)
  if (s.warehouseFilter !== 'all') items = items.filter((a) => a.warehouseId === s.warehouseFilter)
  return items.sort((a, b) => b.triggeredAt.localeCompare(a.triggeredAt))
}

export function getInventoryStatsView(client: InventoryClientStore) {
  const stats = getInventoryStats(client.store)
  return {
    totalSkus: stats.totalSkus,
    totalWarehouses: stats.totalWarehouses,
    totalStockLevels: stats.totalStockLevels,
    totalTransfers: stats.totalTransfers,
    totalAudits: stats.totalAudits,
    totalAlerts: stats.totalAlerts,
    activeAlerts: stats.activeAlerts,
    inTransitTransfers: stats.inTransitTransfers,
    lowStockSkus: stats.lowStockSkus,
    bySkuStatus: stats.bySkuStatus,
    byWarehouseStatus: stats.byWarehouseStatus,
    byTransferStatus: stats.byTransferStatus,
    byAuditStatus: stats.byAuditStatus,
    byAlertSeverity: stats.byAlertSeverity,
  }
}

export const inventoryActions = {
  createWarehouse: (input: CreateWarehouseInput) => createWarehouseAction(inventoryClient, input),
  setWarehouseStatus: (id: string, status: WarehouseStatus) => setWarehouseStatusAction(inventoryClient, id, status),
  updateWarehouse: (id: string, patch: Partial<Warehouse>) => updateWarehouseAction(inventoryClient, id, patch),
  deleteWarehouse: (id: string) => deleteWarehouseAction(inventoryClient, id),
  createSku: (input: CreateSkuInput) => createSkuAction(inventoryClient, input),
  updateSku: (id: string, patch: Partial<Sku>) => updateSkuAction(inventoryClient, id, patch),
  deleteSku: (id: string) => deleteSkuAction(inventoryClient, id),
  upsertStockLevel: (skuId: string, warehouseId: string, patch: Partial<{ onHand: number; reserved: number; committed: number; inTransit: number; reorderPoint: number; safetyStock: number; maxStock: number; averageDailySales: number }>) => upsertStockLevelAction(inventoryClient, skuId, warehouseId, patch),
  adjustStock: (id: string, delta: number, reason: 'damaged' | 'expired' | 'lost' | 'found' | 'stocktake' | 'manual' | 'recount') => adjustStockAction(inventoryClient, id, delta, reason),
  reserveStock: (id: string, qty: number) => reserveStockAction(inventoryClient, id, qty),
  releaseStock: (id: string, qty: number) => releaseStockAction(inventoryClient, id, qty),
  createTransfer: (input: CreateStockTransferInput) => createTransferAction(inventoryClient, input),
  transitionTransfer: (id: string, status: StockTransferStatus) => transitionTransferAction(inventoryClient, id, status),
  receiveTransferLine: (id: string, lineId: string, qty: number) => receiveTransferLineAction(inventoryClient, id, lineId, qty),
  createAudit: (input: CreateStockAuditInput) => createAuditAction(inventoryClient, input),
  transitionAudit: (id: string, status: StockAuditStatus) => transitionAuditAction(inventoryClient, id, status),
  addAuditLine: (id: string, skuId: string, skuCode: string, counted: number) => { const l = addAuditLineAction(inventoryClient, id, skuId); void l; void skuCode; void counted },
  acknowledgeAlert: (id: string, by: string) => acknowledgeAlertAction(inventoryClient, id, by),
  markAlertOrdered: (id: string, qty: number, ref: string) => markAlertOrderedAction(inventoryClient, id, qty, ref),
  resolveAlert: (id: string, by: string, notes: string) => resolveAlertAction(inventoryClient, id, by, notes),
  ignoreAlert: (id: string, by: string, reason: string) => ignoreAlertAction(inventoryClient, id, by, reason),
}

export function createWarehouseAction(client: InventoryClientStore, input: CreateWarehouseInput): Warehouse {
  const w = createWarehouse(client.store, input)
  client.store._whView.set(w.id, toWarehouseView(w))
  return w
}

export function setWarehouseStatusAction(client: InventoryClientStore, id: string, status: WarehouseStatus): Warehouse {
  const w = setWarehouseStatus(client.store, id, status)
  client.store._whView.set(w.id, toWarehouseView(w))
  return w
}

export function updateWarehouseAction(client: InventoryClientStore, id: string, patch: Partial<Warehouse>): Warehouse {
  const w = updateWarehouse(client.store, id, patch)
  client.store._whView.set(w.id, toWarehouseView(w))
  return w
}

export function deleteWarehouseAction(client: InventoryClientStore, id: string): void {
  deleteWarehouse(client.store, id)
  client.store._whView.delete(id)
}

export function createSkuAction(client: InventoryClientStore, input: CreateSkuInput): Sku {
  const k = createSku(client.store, input)
  client.store._skuView.set(k.id, toSkuView(k))
  return k
}

export function updateSkuAction(client: InventoryClientStore, id: string, patch: Partial<Sku>): Sku {
  const k = updateSku(client.store, id, patch)
  client.store._skuView.set(k.id, toSkuView(k))
  return k
}

export function deleteSkuAction(client: InventoryClientStore, id: string): void {
  deleteSku(client.store, id)
  client.store._skuView.delete(id)
}

export function upsertStockLevelAction(client: InventoryClientStore, skuId: string, warehouseId: string, patch: Partial<{ onHand: number; reserved: number; committed: number; inTransit: number; reorderPoint: number; safetyStock: number; maxStock: number; averageDailySales: number }>): StockLevel {
  const l = upsertStockLevel(client.store, skuId, warehouseId, patch)
  client.store._slView.set(l.id, toStockLevelView(l))
  return l
}

export function adjustStockAction(client: InventoryClientStore, id: string, delta: number, reason: 'damaged' | 'expired' | 'lost' | 'found' | 'stocktake' | 'manual' | 'recount', userId: string = 'system', reference: string = '', notes: string = ''): StockLevel {
  const sl = client.store.stockLevels.get(id)
  if (!sl) throw new Error(`StockLevel ${id} not found`)
  adjustStock(client.store, sl.skuId, sl.warehouseId, delta, reason, userId, reference, notes)
  const updated = client.store.stockLevels.get(id)
  if (updated) client.store._slView.set(id, toStockLevelView(updated))
  return updated!
}

export function reserveStockAction(client: InventoryClientStore, id: string, qty: number, reference: string = '', userId: string = 'system'): StockLevel {
  const sl = client.store.stockLevels.get(id)
  if (!sl) throw new Error(`StockLevel ${id} not found`)
  reserveStock(client.store, sl.skuId, sl.warehouseId, qty, reference, userId)
  const updated = client.store.stockLevels.get(id)
  if (updated) client.store._slView.set(id, toStockLevelView(updated))
  return updated!
}

export function releaseStockAction(client: InventoryClientStore, id: string, qty: number, reference: string = '', userId: string = 'system'): StockLevel {
  const sl = client.store.stockLevels.get(id)
  if (!sl) throw new Error(`StockLevel ${id} not found`)
  releaseStock(client.store, sl.skuId, sl.warehouseId, qty, reference, userId)
  const updated = client.store.stockLevels.get(id)
  if (updated) client.store._slView.set(id, toStockLevelView(updated))
  return updated!
}

export function createTransferAction(client: InventoryClientStore, input: CreateStockTransferInput): StockTransfer {
  const t = createStockTransfer(client.store, input)
  client.store._trView.set(t.id, toTransferView(t))
  return t
}

export function transitionTransferAction(client: InventoryClientStore, id: string, status: StockTransferStatus): StockTransfer {
  const t = transitionTransfer(client.store, id, status)
  client.store._trView.set(t.id, toTransferView(t))
  return t
}

export function receiveTransferLineAction(client: InventoryClientStore, id: string, lineId: string, qty: number): StockTransfer {
  const t = receiveTransferLine(client.store, id, lineId, qty)
  client.store._trView.set(t.id, toTransferView(t))
  return t
}

export function createAuditAction(client: InventoryClientStore, input: CreateStockAuditInput): StockAudit {
  const a = createStockAudit(client.store, input)
  client.store._auView.set(a.id, toAuditView(a))
  return a
}

export function transitionAuditAction(client: InventoryClientStore, id: string, status: StockAuditStatus, by: string = 'admin'): StockAudit {
  const a = transitionAudit(client.store, id, status, by)
  client.store._auView.set(a.id, toAuditView(a))
  return a
}

export function addAuditLineAction(client: InventoryClientStore, id: string, skuId: string): StockAudit {
  addAuditLine(client.store, id, skuId)
  const a = client.store.audits.get(id)
  if (a) client.store._auView.set(a.id, toAuditView(a))
  return a!
}

export function acknowledgeAlertAction(client: InventoryClientStore, id: string, by: string): InventoryAlert {
  const a = acknowledgeAlert(client.store, id, by)
  client.store._alView.set(a.id, toAlertView(a))
  return a
}

export function markAlertOrderedAction(client: InventoryClientStore, id: string, qty: number, ref: string): InventoryAlert {
  const a = markAlertOrdered(client.store, id, qty, ref)
  client.store._alView.set(a.id, toAlertView(a))
  return a
}

export function resolveAlertAction(client: InventoryClientStore, id: string, by: string, notes: string): InventoryAlert {
  const a = resolveAlert(client.store, id, { resolutionNotes: notes }, by)
  client.store._alView.set(a.id, toAlertView(a))
  return a
}

export function ignoreAlertAction(client: InventoryClientStore, id: string, by: string, reason: string): InventoryAlert {
  const a = ignoreAlert(client.store, id, reason, by)
  client.store._alView.set(a.id, toAlertView(a))
  return a
}

void createAlertRule; void dispatchChannelForAlert; void evaluateAndTrigger
