import { ConflictError, InvalidStateTransitionError, NotFoundError, ValidationError } from './inventory-errors'
import { INVENTORY_CONFIG } from './inventory-config'
import { assertFound, assertUnique, computeAlertSeverity, generateId, isAlertStatusTransitionAllowed, isAuditStatusTransitionAllowed, isTransferStatusTransitionAllowed, isValidAlertChannel, isValidAlertSeverity, isValidAuditType, isValidSkuStatus, isValidTransferStatus, isValidWarehouseStatus, isValidWarehouseType, isWarehouseStatusTransitionAllowed, nowIso } from './inventory-helpers'
import { appendAudit, getAlert, getAudit, getSku, getTransfer, getWarehouse, listActiveAlerts, listAllAlerts, listAllAudits, listAllMovements, listAllSkus, listAllStockLevels, listAllTransfers, listAllWarehouses, listAuditLinesForAudit, listStockLevelsForSku, listStockLevelsForWarehouse, nextAuditSequence, nextTransferSequence } from './inventory-store'
import type { AlertChannel, AlertRule, CreateSkuInput, CreateStockAuditInput, CreateStockTransferInput, CreateWarehouseInput, InventoryAdjustment, InventoryAlert, InventoryMovement, InventoryStats, InventoryStore, ResolveAlertInput, Sku, StockAudit, StockAuditLine, StockAuditStatus, StockLevel, StockTransfer, StockTransferStatus, UpdateWarehouseInput, Warehouse, WarehouseStatus } from './inventory-types'

export function createWarehouse(store: InventoryStore, input: CreateWarehouseInput): Warehouse {
  if (!input.code || input.code.trim().length === 0) throw new ValidationError('Code is required', 'code')
  if (!input.name || input.name.trim().length === 0) throw new ValidationError('Name is required', 'name')
  if (!isValidWarehouseType(input.type)) throw new ValidationError('Invalid warehouse type', 'type')
  if (!isValidWarehouseStatus(input.status)) throw new ValidationError('Invalid warehouse status', 'status')
  if (!input.address?.city || !input.address?.countryCode) throw new ValidationError('Address city and country are required', 'address')
  if (input.capacityUnits < 0) throw new ValidationError('Capacity cannot be negative', 'capacityUnits')
  if (input.fulfillmentLeadTimeDays < 0) throw new ValidationError('Lead time cannot be negative', 'fulfillmentLeadTimeDays')
  assertUnique(listAllWarehouses(store), (w) => w.code === input.code, `Warehouse with code '${input.code}' already exists`)
  if (input.isDefault) { for (const w of listAllWarehouses(store)) { w.isDefault = false } }
  const now = nowIso()
  const w: Warehouse = {
    id: generateId('wh'),
    code: input.code,
    name: input.name,
    type: input.type,
    status: input.status,
    address: { ...input.address, street1: input.address.street1 },
    contact: { ...input.contact },
    capacityUnits: input.capacityUnits,
    capacityUsed: 0,
    zones: (input.zones ?? []).map((z) => ({ ...z })),
    isDefault: input.isDefault,
    supportsReturns: input.supportsReturns,
    supportsHazmat: input.supportsHazmat,
    supportsColdChain: input.supportsColdChain,
    operatingHours: { ...input.operatingHours },
    cutoffTime: input.cutoffTime,
    fulfillmentLeadTimeDays: input.fulfillmentLeadTimeDays,
    createdAt: now,
    updatedAt: now,
  }
  if (input.address.street2 !== undefined) w.address.street2 = input.address.street2
  if (input.operatingHours.saturday !== undefined) w.operatingHours.saturday = input.operatingHours.saturday
  if (input.operatingHours.sunday !== undefined) w.operatingHours.sunday = input.operatingHours.sunday
  if (input.operatingHours.holidays !== undefined) w.operatingHours.holidays = input.operatingHours.holidays
  store.warehouses.set(w.id, w)
  appendAudit(store, 'inventory.warehouse_created', { id: w.id, code: w.code })
  return w
}

export function updateWarehouse(store: InventoryStore, id: string, patch: UpdateWarehouseInput): Warehouse {
  const w = assertFound(getWarehouse(store, id), 'Warehouse', id)
  if (patch.code && patch.code !== w.code) assertUnique(listAllWarehouses(store), (x) => x.code === patch.code, `Warehouse code '${patch.code}' already in use`)
  if (patch.type && !isValidWarehouseType(patch.type)) throw new ValidationError('Invalid warehouse type', 'type')
  if (patch.status && !isValidWarehouseStatus(patch.status)) throw new ValidationError('Invalid warehouse status', 'status')
  if (patch.capacityUnits !== undefined && patch.capacityUnits < 0) throw new ValidationError('Capacity cannot be negative', 'capacityUnits')
  if (patch.isDefault) { for (const x of listAllWarehouses(store)) { if (x.id !== w.id) x.isDefault = false } }
  if (patch.code !== undefined) w.code = patch.code
  if (patch.name !== undefined) w.name = patch.name
  if (patch.type !== undefined) w.type = patch.type
  if (patch.status !== undefined) w.status = patch.status
  if (patch.address !== undefined) w.address = { ...w.address, ...patch.address }
  if (patch.contact !== undefined) w.contact = { ...patch.contact }
  if (patch.capacityUnits !== undefined) w.capacityUnits = patch.capacityUnits
  if (patch.zones !== undefined) w.zones = patch.zones.map((z) => ({ ...z }))
  if (patch.isDefault !== undefined) w.isDefault = patch.isDefault
  if (patch.supportsReturns !== undefined) w.supportsReturns = patch.supportsReturns
  if (patch.supportsHazmat !== undefined) w.supportsHazmat = patch.supportsHazmat
  if (patch.supportsColdChain !== undefined) w.supportsColdChain = patch.supportsColdChain
  if (patch.operatingHours !== undefined) w.operatingHours = { ...w.operatingHours, ...patch.operatingHours }
  if (patch.cutoffTime !== undefined) w.cutoffTime = patch.cutoffTime
  if (patch.fulfillmentLeadTimeDays !== undefined) w.fulfillmentLeadTimeDays = patch.fulfillmentLeadTimeDays
  w.updatedAt = nowIso()
  appendAudit(store, 'inventory.warehouse_updated', { id: w.id })
  return w
}

export function setWarehouseStatus(store: InventoryStore, id: string, status: WarehouseStatus): Warehouse {
  const w = assertFound(getWarehouse(store, id), 'Warehouse', id)
  if (!isValidWarehouseStatus(status)) throw new ValidationError('Invalid warehouse status', 'status')
  if (w.status === status) return w
  if (!isWarehouseStatusTransitionAllowed(w.status, status)) throw new InvalidStateTransitionError(w.status, status)
  w.status = status
  w.updatedAt = nowIso()
  appendAudit(store, 'inventory.warehouse_status_changed', { id: w.id, status })
  return w
}

export function deleteWarehouse(store: InventoryStore, id: string): void {
  const w = assertFound(getWarehouse(store, id), 'Warehouse', id)
  const levels = listStockLevelsForWarehouse(store, id)
  if (levels.some((l) => l.onHand > 0)) throw new ConflictError('Warehouse has stock and cannot be deleted', 'onHand')
  store.warehouses.delete(id)
  appendAudit(store, 'inventory.warehouse_deleted', { id, code: w.code })
}

export function createSku(store: InventoryStore, input: CreateSkuInput): Sku {
  if (!input.code || input.code.trim().length === 0) throw new ValidationError('Code is required', 'code')
  if (!input.productName || input.productName.trim().length === 0) throw new ValidationError('Product name is required', 'productName')
  if (!isValidSkuStatus(input.status)) throw new ValidationError('Invalid SKU status', 'status')
  if (input.cost < 0) throw new ValidationError('Cost cannot be negative', 'cost')
  if (input.price < 0) throw new ValidationError('Price cannot be negative', 'price')
  if (input.minOrderQty <= 0) throw new ValidationError('Min order quantity must be positive', 'minOrderQty')
  if (input.maxOrderQty < input.minOrderQty) throw new ValidationError('Max order quantity must be >= min', 'maxOrderQty')
  if (input.maxStock < input.safetyStock) throw new ValidationError('Max stock must be >= safety stock', 'maxStock')
  assertUnique(listAllSkus(store), (s) => s.code === input.code, `SKU code '${input.code}' already exists`)
  const now = nowIso()
  const sku: Sku = {
    id: generateId('sku'),
    code: input.code,
    barcode: input.barcode,
    slug: input.slug,
    productId: input.productId,
    variantId: input.variantId,
    productName: input.productName,
    variantName: input.variantName,
    status: input.status,
    cost: input.cost,
    costCurrency: input.costCurrency,
    price: input.price,
    priceCurrency: input.priceCurrency,
    taxCategory: input.taxCategory,
    minOrderQty: input.minOrderQty,
    maxOrderQty: input.maxOrderQty,
    reorderPoint: input.reorderPoint,
    safetyStock: input.safetyStock,
    maxStock: input.maxStock,
    dimensions: { ...input.dimensions },
    hazmat: input.hazmat,
    temperatureControlled: input.temperatureControlled,
    countryOfOrigin: input.countryOfOrigin,
    hsCode: input.hsCode,
    createdAt: now,
    updatedAt: now,
  }
  store.skus.set(sku.id, sku)
  appendAudit(store, 'inventory.sku_created', { id: sku.id, code: sku.code })
  return sku
}

export function updateSku(store: InventoryStore, id: string, patch: Partial<CreateSkuInput>): Sku {
  const s = assertFound(getSku(store, id), 'Sku', id)
  if (patch.code && patch.code !== s.code) assertUnique(listAllSkus(store), (x) => x.code === patch.code, `SKU code '${patch.code}' already exists`)
  if (patch.status && !isValidSkuStatus(patch.status)) throw new ValidationError('Invalid SKU status', 'status')
  if (patch.cost !== undefined && patch.cost < 0) throw new ValidationError('Cost cannot be negative', 'cost')
  if (patch.price !== undefined && patch.price < 0) throw new ValidationError('Price cannot be negative', 'price')
  if (patch.code !== undefined) s.code = patch.code
  if (patch.barcode !== undefined) s.barcode = patch.barcode
  if (patch.slug !== undefined) s.slug = patch.slug
  if (patch.productId !== undefined) s.productId = patch.productId
  if (patch.variantId !== undefined) s.variantId = patch.variantId
  if (patch.productName !== undefined) s.productName = patch.productName
  if (patch.variantName !== undefined) s.variantName = patch.variantName
  if (patch.status !== undefined) s.status = patch.status
  if (patch.cost !== undefined) s.cost = patch.cost
  if (patch.costCurrency !== undefined) s.costCurrency = patch.costCurrency
  if (patch.price !== undefined) s.price = patch.price
  if (patch.priceCurrency !== undefined) s.priceCurrency = patch.priceCurrency
  if (patch.taxCategory !== undefined) s.taxCategory = patch.taxCategory
  if (patch.minOrderQty !== undefined) s.minOrderQty = patch.minOrderQty
  if (patch.maxOrderQty !== undefined) s.maxOrderQty = patch.maxOrderQty
  if (patch.reorderPoint !== undefined) s.reorderPoint = patch.reorderPoint
  if (patch.safetyStock !== undefined) s.safetyStock = patch.safetyStock
  if (patch.maxStock !== undefined) s.maxStock = patch.maxStock
  if (patch.dimensions !== undefined) s.dimensions = { ...patch.dimensions }
  if (patch.hazmat !== undefined) s.hazmat = patch.hazmat
  if (patch.temperatureControlled !== undefined) s.temperatureControlled = patch.temperatureControlled
  if (patch.countryOfOrigin !== undefined) s.countryOfOrigin = patch.countryOfOrigin
  if (patch.hsCode !== undefined) s.hsCode = patch.hsCode
  s.updatedAt = nowIso()
  appendAudit(store, 'inventory.sku_updated', { id: s.id })
  return s
}

export function deleteSku(store: InventoryStore, id: string): void {
  const s = assertFound(getSku(store, id), 'Sku', id)
  const levels = listStockLevelsForSku(store, id)
  if (levels.some((l) => l.onHand > 0)) throw new ConflictError('SKU has stock and cannot be deleted', 'onHand')
  store.skus.delete(id)
  appendAudit(store, 'inventory.sku_deleted', { id, code: s.code })
}

export function upsertStockLevel(store: InventoryStore, skuId: string, warehouseId: string, patch: Partial<Omit<StockLevel, 'id' | 'skuId' | 'warehouseId' | 'createdAt' | 'updatedAt'>>): StockLevel {
  assertFound(getSku(store, skuId), 'Sku', skuId)
  assertFound(getWarehouse(store, warehouseId), 'Warehouse', warehouseId)
  const existing = listAllStockLevels(store).find((l) => l.skuId === skuId && l.warehouseId === warehouseId)
  const now = nowIso()
  if (existing) {
    if (patch.onHand !== undefined) existing.onHand = Math.max(0, patch.onHand)
    if (patch.reserved !== undefined) existing.reserved = Math.max(0, patch.reserved)
    if (patch.committed !== undefined) existing.committed = Math.max(0, patch.committed)
    if (patch.inTransit !== undefined) existing.inTransit = Math.max(0, patch.inTransit)
    if (patch.reorderPoint !== undefined) existing.reorderPoint = patch.reorderPoint
    if (patch.safetyStock !== undefined) existing.safetyStock = patch.safetyStock
    if (patch.maxStock !== undefined) existing.maxStock = patch.maxStock
    if (patch.averageDailySales !== undefined) existing.averageDailySales = patch.averageDailySales
    if (existing.reorderPoint < 0) throw new ValidationError('Reorder point cannot be negative', 'reorderPoint')
    existing.available = Math.max(0, existing.onHand - existing.reserved - existing.committed)
    existing.daysOfCover = existing.averageDailySales > 0 ? Math.round((existing.onHand / existing.averageDailySales) * 10) / 10 : 0
    existing.updatedAt = now
    appendAudit(store, 'inventory.stock_level_updated', { id: existing.id, skuId, warehouseId })
    return existing
  }
  const onHand = patch.onHand ?? 0
  void onHand
  const reserved = patch.reserved ?? 0
  const committed = patch.committed ?? 0
  const inTransit = patch.inTransit ?? 0
  const sl: StockLevel = {
    id: generateId('sl'),
    skuId, warehouseId, onHand, reserved, committed, inTransit,
    available: Math.max(0, onHand - reserved - committed),
    reorderPoint: patch.reorderPoint ?? 0,
    safetyStock: patch.safetyStock ?? 0,
    maxStock: patch.maxStock ?? 0,
    averageDailySales: patch.averageDailySales ?? 0,
    daysOfCover: 0,
    createdAt: now,
    updatedAt: now,
  }
  sl.daysOfCover = sl.averageDailySales > 0 ? Math.round((sl.onHand / sl.averageDailySales) * 10) / 10 : 0
  store.stockLevels.set(sl.id, sl)
  appendAudit(store, 'inventory.stock_level_created', { id: sl.id, skuId, warehouseId })
  return sl
}

export function adjustStock(store: InventoryStore, skuId: string, warehouseId: string, delta: number, reason: 'damaged' | 'expired' | 'lost' | 'found' | 'stocktake' | 'manual' | 'recount', userId: string, reference: string, notes: string): InventoryAdjustment {
  const sl = listAllStockLevels(store).find((l) => l.skuId === skuId && l.warehouseId === warehouseId)
  if (!sl) throw new NotFoundError('StockLevel', `${skuId}@${warehouseId}`)
  if (sl.onHand + delta < 0) throw new ConflictError('Adjustment would result in negative stock', 'quantity')
  const now = nowIso()
  sl.onHand += delta
  sl.available = Math.max(0, sl.onHand - sl.reserved - sl.committed)
  sl.updatedAt = now
  const adj: InventoryAdjustment = {
    id: generateId('adj'),
    skuId, warehouseId, quantity: delta, reason, reference, userId, notes, createdAt: now,
  }
  store.adjustments.set(adj.id, adj)
  recordMovement(store, skuId, warehouseId, delta > 0 ? 'in' : 'out', Math.abs(delta), reference, userId, notes)
  appendAudit(store, 'inventory.adjustment_created', { id: adj.id, skuId, warehouseId, quantity: delta })
  return adj
}

export function reserveStock(store: InventoryStore, skuId: string, warehouseId: string, quantity: number, reference: string, userId: string): StockLevel {
  if (quantity <= 0) throw new ValidationError('Reservation quantity must be positive', 'quantity')
  const sl = listAllStockLevels(store).find((l) => l.skuId === skuId && l.warehouseId === warehouseId)
  if (!sl) throw new NotFoundError('StockLevel', `${skuId}@${warehouseId}`)
  if (sl.available < quantity) throw new ConflictError('Insufficient available stock', 'available')
  sl.reserved += quantity
  sl.available = Math.max(0, sl.onHand - sl.reserved - sl.committed)
  sl.updatedAt = nowIso()
  recordMovement(store, skuId, warehouseId, 'reservation', quantity, reference, userId, '')
  appendAudit(store, 'inventory.stock_reserved', { skuId, warehouseId, quantity })
  return sl
}

export function releaseStock(store: InventoryStore, skuId: string, warehouseId: string, quantity: number, reference: string, userId: string): StockLevel {
  if (quantity <= 0) throw new ValidationError('Release quantity must be positive', 'quantity')
  const sl = listAllStockLevels(store).find((l) => l.skuId === skuId && l.warehouseId === warehouseId)
  if (!sl) throw new NotFoundError('StockLevel', `${skuId}@${warehouseId}`)
  sl.reserved = Math.max(0, sl.reserved - quantity)
  sl.available = Math.max(0, sl.onHand - sl.reserved - sl.committed)
  sl.updatedAt = nowIso()
  recordMovement(store, skuId, warehouseId, 'release', quantity, reference, userId, '')
  appendAudit(store, 'inventory.stock_released', { skuId, warehouseId, quantity })
  return sl
}

export function commitStock(store: InventoryStore, skuId: string, warehouseId: string, quantity: number, reference: string, userId: string): StockLevel {
  if (quantity <= 0) throw new ValidationError('Commit quantity must be positive', 'quantity')
  const sl = listAllStockLevels(store).find((l) => l.skuId === skuId && l.warehouseId === warehouseId)
  if (!sl) throw new NotFoundError('StockLevel', `${skuId}@${warehouseId}`)
  if (sl.reserved < quantity) throw new ConflictError('Cannot commit more than reserved', 'reserved')
  sl.reserved -= quantity
  sl.onHand = Math.max(0, sl.onHand - quantity)
  sl.committed += quantity
  sl.available = Math.max(0, sl.onHand - sl.reserved - sl.committed)
  sl.updatedAt = nowIso()
  recordMovement(store, skuId, warehouseId, 'commit', quantity, reference, userId, '')
  appendAudit(store, 'inventory.stock_committed', { skuId, warehouseId, quantity })
  return sl
}

function recordMovement(store: InventoryStore, skuId: string, warehouseId: string, type: InventoryMovement['type'], quantity: number, reference: string, userId: string, notes: string): InventoryMovement {
  const m: InventoryMovement = {
    id: generateId('mvm'), skuId, warehouseId, type, quantity, reference, notes, userId,
    occurredAt: nowIso(), createdAt: nowIso(),
  }
  store.movements.set(m.id, m)
  return m
}

export function createStockTransfer(store: InventoryStore, input: CreateStockTransferInput): StockTransfer {
  if (input.fromWarehouseId === input.toWarehouseId) throw new ValidationError('From and to warehouses must differ', 'toWarehouseId')
  assertFound(getWarehouse(store, input.fromWarehouseId), 'Warehouse', input.fromWarehouseId)
  assertFound(getWarehouse(store, input.toWarehouseId), 'Warehouse', input.toWarehouseId)
  if (input.lines.length === 0) throw new ValidationError('At least one line is required', 'lines')
  if (input.lines.length > INVENTORY_CONFIG.maxTransferLines) throw new ValidationError(`Max ${INVENTORY_CONFIG.maxTransferLines} lines per transfer`, 'lines')
  for (const l of input.lines) {
    assertFound(getSku(store, l.skuId), 'Sku', l.skuId)
    if (l.quantity <= 0) throw new ValidationError('Line quantity must be positive', 'lines')
  }
  const totalUnits = input.lines.reduce((s, l) => s + l.quantity, 0)
  const now = nowIso()
  const t: StockTransfer = {
    id: generateId('xfr'),
    transferNumber: `ST-${String(nextTransferSequence(store)).padStart(6, '0')}`,
    fromWarehouseId: input.fromWarehouseId,
    toWarehouseId: input.toWarehouseId,
    reason: input.reason,
    status: 'draft',
    lines: input.lines.map((l) => ({ id: generateId('xln'), skuId: l.skuId, skuCode: l.skuCode, quantity: l.quantity, shippedQuantity: 0, receivedQuantity: 0, notes: l.notes })),
    totalUnits, totalSkus: input.lines.length,
    notes: input.notes, createdBy: input.createdBy, createdAt: now, updatedAt: now,
  }
  if (input.estimatedArrival !== undefined) t.estimatedArrival = input.estimatedArrival
  if (input.carrier !== undefined) t.carrier = input.carrier
  if (input.trackingNumber !== undefined) t.trackingNumber = input.trackingNumber
  store.transfers.set(t.id, t)
  appendAudit(store, 'inventory.transfer_created', { id: t.id, transferNumber: t.transferNumber })
  return t
}

export function transitionTransfer(store: InventoryStore, id: string, to: StockTransferStatus, by?: string): StockTransfer {
  const t = assertFound(getTransfer(store, id), 'Transfer', id)
  if (!isValidTransferStatus(to)) throw new ValidationError('Invalid transfer status', 'status')
  if (t.status === to) return t
  if (!isTransferStatusTransitionAllowed(t.status, to)) throw new InvalidStateTransitionError(t.status, to)
  const now = nowIso()
  if (to === 'in_transit') {
    for (const l of t.lines) {
      const sl = listAllStockLevels(store).find((s) => s.skuId === l.skuId && s.warehouseId === t.fromWarehouseId)
      if (!sl || sl.available < l.quantity) throw new ConflictError(`Insufficient stock for SKU ${l.skuCode}`, l.skuId)
      sl.reserved += l.quantity
      sl.available = Math.max(0, sl.onHand - sl.reserved - sl.committed)
      sl.inTransit += l.quantity
      sl.updatedAt = now
      l.shippedQuantity = l.quantity
    }
    t.shippedAt = now
  }
  if (to === 'received' || to === 'partial') {
    for (const l of t.lines) {
      const from = listAllStockLevels(store).find((s) => s.skuId === l.skuId && s.warehouseId === t.fromWarehouseId)
      if (from) {
        from.reserved = Math.max(0, from.reserved - l.shippedQuantity)
        from.inTransit = Math.max(0, from.inTransit - l.shippedQuantity)
        from.updatedAt = now
      }
    }
  }
  if (to === 'approved' as string) {
    // not a state, ignore
  }
  t.status = to
  t.updatedAt = now
  if (by) t.approvedBy = by
  appendAudit(store, 'inventory.transfer_status_changed', { id: t.id, status: to })
  return t
}

export function receiveTransferLine(store: InventoryStore, transferId: string, lineId: string, receivedQuantity: number): StockTransfer {
  const t = assertFound(getTransfer(store, transferId), 'Transfer', transferId)
  if (t.status !== 'in_transit' && t.status !== 'partial') throw new ConflictError(`Cannot receive transfer in status '${t.status}'`, 'status')
  const line = t.lines.find((l) => l.id === lineId)
  if (!line) throw new NotFoundError('TransferLine', lineId)
  if (receivedQuantity < 0) throw new ValidationError('Received quantity cannot be negative', 'quantity')
  const newReceived = Math.min(line.shippedQuantity, line.receivedQuantity + receivedQuantity)
  const actualReceived = newReceived - line.receivedQuantity
  line.receivedQuantity = newReceived
  const dest = listAllStockLevels(store).find((s) => s.skuId === line.skuId && s.warehouseId === t.toWarehouseId)
  if (!dest) {
    upsertStockLevel(store, line.skuId, t.toWarehouseId, { onHand: actualReceived, reorderPoint: 0, safetyStock: 0, maxStock: 0 })
  } else {
    dest.onHand += actualReceived
    dest.available = Math.max(0, dest.onHand - dest.reserved - dest.committed)
    dest.updatedAt = nowIso()
  }
  if (actualReceived > 0) recordMovement(store, line.skuId, t.toWarehouseId, 'in', actualReceived, t.transferNumber, 'system', 'transfer_in')
  const allReceived = t.lines.every((l) => l.receivedQuantity >= l.shippedQuantity)
  const now = nowIso()
  t.status = allReceived ? 'received' : 'partial'
  t.receivedAt = now
  t.updatedAt = now
  appendAudit(store, 'inventory.transfer_line_received', { transferId, lineId, receivedQuantity: actualReceived })
  return t
}

export function createStockAudit(store: InventoryStore, input: CreateStockAuditInput): StockAudit {
  assertFound(getWarehouse(store, input.warehouseId), 'Warehouse', input.warehouseId)
  if (!isValidAuditType(input.type)) throw new ValidationError('Invalid audit type', 'type')
  if (!input.scheduledAt) throw new ValidationError('Scheduled at is required', 'scheduledAt')
  const now = nowIso()
  const a: StockAudit = {
    id: generateId('aud'),
    auditNumber: `AUD-${String(nextAuditSequence(store)).padStart(6, '0')}`,
    warehouseId: input.warehouseId,
    type: input.type,
    status: 'planned',
    scheduledAt: input.scheduledAt,
    totalSkus: 0, totalLinesCounted: 0, totalDiscrepancies: 0, totalVariance: 0,
    notes: input.notes, createdBy: input.createdBy, createdAt: now, updatedAt: now,
  }
  store.audits.set(a.id, a)
  appendAudit(store, 'inventory.audit_created', { id: a.id, auditNumber: a.auditNumber })
  return a
}

export function transitionAudit(store: InventoryStore, id: string, to: StockAuditStatus, by: string): StockAudit {
  const a = assertFound(getAudit(store, id), 'Audit', id)
  if (!isAuditStatusTransitionAllowed(a.status, to)) throw new InvalidStateTransitionError(a.status, to)
  const now = nowIso()
  if (to === 'in_progress' && !a.startedAt) a.startedAt = now
  if (to === 'completed') a.completedAt = now
  a.status = to
  a.updatedAt = now
  appendAudit(store, 'inventory.audit_status_changed', { id: a.id, status: to, by })
  return a
}

export function addAuditLine(store: InventoryStore, auditId: string, skuId: string): StockAuditLine {
  const a = assertFound(getAudit(store, auditId), 'Audit', auditId)
  if (a.status !== 'in_progress') throw new ConflictError(`Cannot add lines to audit in status '${a.status}'`, 'status')
  const sku = assertFound(getSku(store, skuId), 'Sku', skuId)
  const expected = listAllStockLevels(store).find((s) => s.skuId === skuId && s.warehouseId === a.warehouseId)?.onHand ?? 0
  const now = nowIso()
  const line: StockAuditLine = {
    id: generateId('aln'),
    auditId, skuId, skuCode: sku.code, expectedQuantity: expected, countedQuantity: 0, variance: -expected, notes: '', countedBy: '', countedAt: now,
  }
  store.auditLines.set(line.id, line)
  a.totalSkus += 1
  a.updatedAt = now
  appendAudit(store, 'inventory.audit_line_added', { auditId, lineId: line.id, skuId })
  return line
}

export function countAuditLine(store: InventoryStore, auditId: string, lineId: string, countedQuantity: number, countedBy: string, notes: string): StockAuditLine {
  const a = assertFound(getAudit(store, auditId), 'Audit', auditId)
  if (a.status !== 'in_progress') throw new ConflictError(`Cannot count lines in audit with status '${a.status}'`, 'status')
  const line = assertFound(listAuditLinesForAudit(store, auditId).find((l) => l.id === lineId), 'AuditLine', lineId)
  if (countedQuantity < 0) throw new ValidationError('Counted quantity cannot be negative', 'countedQuantity')
  line.countedQuantity = countedQuantity
  line.variance = countedQuantity - line.expectedQuantity
  line.countedBy = countedBy
  line.countedAt = nowIso()
  if (notes) line.notes = notes
  a.totalLinesCounted += 1
  if (line.variance !== 0) a.totalDiscrepancies += 1
  a.totalVariance += line.variance
  a.updatedAt = nowIso()
  appendAudit(store, 'inventory.audit_line_counted', { auditId, lineId, countedQuantity, countedBy })
  return line
}

export function evaluateAndTrigger(store: InventoryStore, skuId: string, warehouseId: string): InventoryAlert | null {
  const sku = assertFound(getSku(store, skuId), 'Sku', skuId)
  assertFound(getWarehouse(store, warehouseId), 'Warehouse', warehouseId)
  const sl = listAllStockLevels(store).find((s) => s.skuId === skuId && s.warehouseId === warehouseId)
  void sl
  const available = sl?.available ?? 0
  let type: InventoryAlert['type'] | null = null
  if (available <= 0) type = 'out_of_stock'
  else if (available <= sku.reorderPoint) type = 'low_stock'
  if (!type) return null
  const existing = listAllAlerts(store).find((a) => a.skuId === skuId && a.warehouseId === warehouseId && a.type === type && (a.status === 'active' || a.status === 'acknowledged'))
  if (existing) return existing
  const severity = computeAlertSeverity(available, sku.reorderPoint, type)
  const now = nowIso()
  const alert: InventoryAlert = {
    id: generateId('alt'),
    skuId, warehouseId, type, severity, status: 'active',
    message: `${sku.code}: ${type.replace(/_/g, ' ')} (${available}/${sku.reorderPoint})`,
    threshold: sku.reorderPoint,
    currentQuantity: available,
    triggeredAt: now, createdAt: now, updatedAt: now,
  }
  store.alerts.set(alert.id, alert)
  appendAudit(store, 'inventory.alert_triggered', { id: alert.id, skuId, warehouseId, type, severity })
  return alert
}

export function acknowledgeAlert(store: InventoryStore, id: string, by: string): InventoryAlert {
  const a = assertFound(getAlert(store, id), 'Alert', id)
  if (!isAlertStatusTransitionAllowed(a.status, 'acknowledged')) throw new InvalidStateTransitionError(a.status, 'acknowledged')
  const now = nowIso()
  a.status = 'acknowledged'
  a.acknowledgedAt = now
  a.acknowledgedBy = by
  a.updatedAt = now
  appendAudit(store, 'inventory.alert_acknowledged', { id: a.id, by })
  return a
}

export function markAlertOrdered(store: InventoryStore, id: string, orderedQuantity: number, orderReference: string): InventoryAlert {
  const a = assertFound(getAlert(store, id), 'Alert', id)
  if (orderedQuantity <= 0) throw new ValidationError('Ordered quantity must be positive', 'orderedQuantity')
  if (!isAlertStatusTransitionAllowed(a.status, 'ordered')) throw new InvalidStateTransitionError(a.status, 'ordered')
  const now = nowIso()
  a.status = 'ordered'
  a.orderedAt = now
  a.orderedQuantity = orderedQuantity
  a.orderReference = orderReference
  a.updatedAt = now
  appendAudit(store, 'inventory.alert_ordered', { id: a.id, orderedQuantity, orderReference })
  return a
}

export function resolveAlert(store: InventoryStore, id: string, input: ResolveAlertInput, by: string): InventoryAlert {
  const a = assertFound(getAlert(store, id), 'Alert', id)
  if (!isAlertStatusTransitionAllowed(a.status, 'resolved')) throw new InvalidStateTransitionError(a.status, 'resolved')
  const now = nowIso()
  a.status = 'resolved'
  a.resolvedAt = now
  a.resolvedBy = by
  a.resolutionNotes = input.resolutionNotes
  a.updatedAt = now
  appendAudit(store, 'inventory.alert_resolved', { id: a.id, by })
  return a
}

export function ignoreAlert(store: InventoryStore, id: string, reason: string, by: string): InventoryAlert {
  const a = assertFound(getAlert(store, id), 'Alert', id)
  if (!isAlertStatusTransitionAllowed(a.status, 'ignored')) throw new InvalidStateTransitionError(a.status, 'ignored')
  const now = nowIso()
  a.status = 'ignored'
  a.ignoredAt = now
  a.ignoredBy = by
  a.ignoredReason = reason
  a.updatedAt = now
  appendAudit(store, 'inventory.alert_ignored', { id: a.id, reason, by })
  return a
}

export function dispatchChannelForAlert(store: InventoryStore, id: string, channel: AlertChannel): InventoryAlert {
  if (!isValidAlertChannel(channel)) throw new ValidationError('Invalid alert channel', 'channel')
  const a = assertFound(getAlert(store, id), 'Alert', id)
  const now = nowIso()
  a.lastDispatchChannel = channel
  a.updatedAt = now
  appendAudit(store, 'inventory.alert_dispatched', { id: a.id, channel })
  return a
}

export function createAlertRule(store: InventoryStore, input: { name: string; skuId?: string; warehouseId?: string; type: InventoryAlert['type']; threshold: number; severity: import('./inventory-types').AlertSeverity; channels: AlertChannel[]; isActive: boolean; createdBy: string }): AlertRule {
  if (!input.name) throw new ValidationError('Name is required', 'name')
  if (!isValidAlertSeverity(input.severity)) throw new ValidationError('Invalid severity', 'severity')
  if (input.threshold < 0) throw new ValidationError('Threshold cannot be negative', 'threshold')
  const now = nowIso()
  const rule: AlertRule = {
    id: generateId('rul'),
    name: input.name, type: input.type, threshold: input.threshold, severity: input.severity, channels: [...input.channels], isActive: input.isActive, createdBy: input.createdBy, createdAt: now, updatedAt: now,
  }
  if (input.skuId !== undefined) rule.skuId = input.skuId
  if (input.warehouseId !== undefined) rule.warehouseId = input.warehouseId
  store.alertRules.set(rule.id, rule)
  appendAudit(store, 'inventory.alert_rule_created', { id: rule.id, name: rule.name })
  return rule
}

export { listActiveAlerts, listAllAlerts, listAllAudits, listAllSkus, listAllTransfers, listAllWarehouses } from './inventory-store'

export function getInventoryStats(store: InventoryStore): InventoryStats {
  const skus = listAllSkus(store)
  const warehouses = listAllWarehouses(store)
  const transfers = listAllTransfers(store)
  const audits = listAllAudits(store)
  const alerts = listAllAlerts(store)
  const movements = listAllMovements(store)
  const bySkuStatus: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.skusStatuses) bySkuStatus[s] = skus.filter((x) => x.status === s).length
  const byWarehouseStatus: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.warehouseStatuses) byWarehouseStatus[s] = warehouses.filter((w) => w.status === s).length
  const byTransferStatus: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.transferStatuses) byTransferStatus[s] = transfers.filter((t) => t.status === s).length
  const byAuditStatus: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.auditStatuses) byAuditStatus[s] = audits.filter((a) => a.status === s).length
  const byAlertStatus: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.alertStatuses) byAlertStatus[s] = alerts.filter((a) => a.status === s).length
  const byAlertSeverity: Record<string, number> = {}
  for (const s of INVENTORY_CONFIG.alertSeverities) byAlertSeverity[s] = alerts.filter((a) => a.severity === s).length
  const totalValue = Math.round(skus.reduce((s, x) => {
    const onHand = listAllStockLevels(store).filter((l) => l.skuId === x.id).reduce((sum, l) => sum + l.onHand, 0)
    return s + onHand * x.cost
  }, 0) * 100) / 100
  return {
    totalSkus: skus.length, totalWarehouses: warehouses.length, totalStockLevels: listAllStockLevels(store).length,
    totalTransfers: transfers.length, totalAudits: audits.length, totalAlerts: alerts.length, totalMovements: movements.length,
    totalValue,
    bySkuStatus, byWarehouseStatus, byTransferStatus, byAuditStatus, byAlertStatus, byAlertSeverity,
    activeAlerts: listActiveAlerts(store).length,
    criticalAlerts: alerts.filter((a) => (a.severity === 'critical' || a.severity === 'urgent') && a.status !== 'resolved' && a.status !== 'ignored').length,
    unresolvedAlerts: alerts.filter((a) => a.status !== 'resolved' && a.status !== 'ignored').length,
    pendingTransfers: transfers.filter((t) => t.status === 'pending' || t.status === 'draft').length,
    inTransitTransfers: transfers.filter((t) => t.status === 'in_transit' || t.status === 'partial').length,
    lowStockSkus: skus.filter((s) => {
      const levels = listAllStockLevels(store).filter((l) => l.skuId === s.id)
      return levels.some((l) => l.available > 0 && l.available <= s.reorderPoint)
    }).length,
    outOfStockSkus: skus.filter((s) => listAllStockLevels(store).filter((l) => l.skuId === s.id).every((l) => l.available <= 0)).length,
  }
}
