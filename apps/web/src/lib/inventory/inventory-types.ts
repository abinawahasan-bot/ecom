export type SkuStatus = 'active' | 'inactive' | 'draft' | 'discontinued' | 'archived'
export type WarehouseStatus = 'active' | 'inactive' | 'maintenance' | 'closed' | 'suspended'
export type WarehouseType = 'own' | '3pl' | 'dropship' | 'virtual' | 'consignment' | 'hybrid'
export type StockTransferStatus = 'draft' | 'pending' | 'in_transit' | 'received' | 'partial' | 'cancelled' | 'rejected'
export type StockTransferReason = 'rebalance' | 'replenishment' | 'customer_order' | 'stocktake_correction' | 'returns' | 'recall' | 'manual'
export type StockAuditStatus = 'planned' | 'in_progress' | 'completed' | 'cancelled' | 'on_hold'
export type StockAuditType = 'cycle' | 'full' | 'spot' | 'annual' | 'abc' | 'wall_to_wall'
export type AlertSeverity = 'info' | 'warning' | 'critical' | 'urgent'
export type AlertStatus = 'active' | 'acknowledged' | 'ordered' | 'resolved' | 'ignored' | 'expired'
export type AlertChannel = 'email' | 'sms' | 'webhook' | 'in_app' | 'slack' | 'teams' | 'pagerduty'

export interface SkuDimensions {
  lengthMm: number
  widthMm: number
  heightMm: number
  weightGrams: number
}

export interface Sku {
  id: string
  code: string
  barcode: string
  slug: string
  productId: string
  variantId: string
  productName: string
  variantName: string
  status: SkuStatus
  cost: number
  costCurrency: string
  price: number
  priceCurrency: string
  taxCategory: string
  minOrderQty: number
  maxOrderQty: number
  reorderPoint: number
  safetyStock: number
  maxStock: number
  dimensions: SkuDimensions
  hazmat: boolean
  temperatureControlled: boolean
  countryOfOrigin: string
  hsCode: string
  createdAt: string
  updatedAt: string
}

export interface WarehouseAddress {
  street1: string
  street2?: string
  city: string
  region: string
  postalCode: string
  countryCode: string
  countryName: string
}

export interface WarehouseContact {
  name: string
  email: string
  phone: string
}

export interface WarehouseOperatingHours {
  timezone: string
  weekdays: string
  saturday?: string
  sunday?: string
  holidays?: string
}

export interface WarehouseZone {
  id: string
  code: string
  name: string
  type: 'pick' | 'pack' | 'reserve' | 'bulk' | 'cold' | 'hazmat' | 'returns' | 'quarantine'
  capacityUnits: number
}

export interface Warehouse {
  id: string
  code: string
  name: string
  type: WarehouseType
  status: WarehouseStatus
  address: WarehouseAddress
  contact: WarehouseContact
  capacityUnits: number
  capacityUsed: number
  zones: WarehouseZone[]
  isDefault: boolean
  supportsReturns: boolean
  supportsHazmat: boolean
  supportsColdChain: boolean
  operatingHours: WarehouseOperatingHours
  cutoffTime: string
  fulfillmentLeadTimeDays: number
  createdAt: string
  updatedAt: string
}

export interface StockLevel {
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
  maxStock: number
  averageDailySales: number
  daysOfCover: number
  createdAt: string
  updatedAt: string
}

export interface StockTransferLine {
  id: string
  skuId: string
  skuCode: string
  quantity: number
  shippedQuantity: number
  receivedQuantity: number
  notes: string
}

export interface StockTransfer {
  id: string
  transferNumber: string
  fromWarehouseId: string
  toWarehouseId: string
  reason: StockTransferReason
  status: StockTransferStatus
  lines: StockTransferLine[]
  totalUnits: number
  totalSkus: number
  estimatedArrival?: string
  shippedAt?: string
  receivedAt?: string
  carrier?: string
  trackingNumber?: string
  notes: string
  createdBy: string
  approvedBy?: string
  createdAt: string
  updatedAt: string
}

export interface StockAuditLine {
  id: string
  auditId: string
  skuId: string
  skuCode: string
  expectedQuantity: number
  countedQuantity: number
  variance: number
  notes: string
  countedBy: string
  countedAt: string
}

export interface StockAudit {
  id: string
  auditNumber: string
  warehouseId: string
  type: StockAuditType
  status: StockAuditStatus
  scheduledAt: string
  startedAt?: string
  completedAt?: string
  totalSkus: number
  totalLinesCounted: number
  totalDiscrepancies: number
  totalVariance: number
  notes: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface InventoryAlert {
  id: string
  skuId: string
  warehouseId: string
  type: 'low_stock' | 'out_of_stock' | 'overstock' | 'stockout' | 'reorder_point' | 'slow_moving' | 'dead_stock' | 'expiring' | 'temperature_breach' | 'movement_anomaly'
  severity: AlertSeverity
  status: AlertStatus
  message: string
  threshold: number
  currentQuantity: number
  triggeredAt: string
  acknowledgedAt?: string
  acknowledgedBy?: string
  orderedAt?: string
  orderedQuantity?: number
  orderReference?: string
  resolvedAt?: string
  resolvedBy?: string
  resolutionNotes?: string
  ignoredAt?: string
  ignoredBy?: string
  ignoredReason?: string
  lastDispatchChannel?: AlertChannel
  createdAt: string
  updatedAt: string
}

export interface AlertRule {
  id: string
  name: string
  skuId?: string
  warehouseId?: string
  type: InventoryAlert['type']
  threshold: number
  severity: AlertSeverity
  channels: AlertChannel[]
  isActive: boolean
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface InventoryMovement {
  id: string
  skuId: string
  warehouseId: string
  type: 'in' | 'out' | 'transfer' | 'adjustment' | 'reservation' | 'release' | 'commit' | 'uncommit'
  quantity: number
  reference: string
  notes: string
  userId: string
  occurredAt: string
  createdAt: string
}

export interface InventoryAdjustment {
  id: string
  skuId: string
  warehouseId: string
  quantity: number
  reason: 'damaged' | 'expired' | 'lost' | 'found' | 'stocktake' | 'manual' | 'recount'
  reference: string
  userId: string
  notes: string
  createdAt: string
}

export interface InventoryEvent {
  id: string
  type: string
  payload: Record<string, string | number | boolean | null>
  occurredAt: string
}

export interface InventoryStore {
  skus: Map<string, Sku>
  warehouses: Map<string, Warehouse>
  stockLevels: Map<string, StockLevel>
  transfers: Map<string, StockTransfer>
  audits: Map<string, StockAudit>
  auditLines: Map<string, StockAuditLine>
  adjustments: Map<string, InventoryAdjustment>
  alerts: Map<string, InventoryAlert>
  alertRules: Map<string, AlertRule>
  movements: Map<string, InventoryMovement>
  skuSequence: number
  warehouseSequence: number
  stockLevelSequence: number
  transferSequence: number
  auditSequence: number
  auditLineSequence: number
  adjustmentSequence: number
  alertSequence: number
  alertRuleSequence: number
  movementSequence: number
  events: InventoryEvent[]
}

export interface CreateSkuInput {
  code: string
  barcode: string
  slug: string
  productId: string
  variantId: string
  productName: string
  variantName: string
  status: SkuStatus
  cost: number
  costCurrency: string
  price: number
  priceCurrency: string
  taxCategory: string
  minOrderQty: number
  maxOrderQty: number
  reorderPoint: number
  safetyStock: number
  maxStock: number
  dimensions: SkuDimensions
  hazmat: boolean
  temperatureControlled: boolean
  countryOfOrigin: string
  hsCode: string
}

export interface CreateWarehouseInput {
  code: string
  name: string
  type: WarehouseType
  status: WarehouseStatus
  address: WarehouseAddress
  contact: WarehouseContact
  capacityUnits: number
  zones: WarehouseZone[]
  isDefault: boolean
  supportsReturns: boolean
  supportsHazmat: boolean
  supportsColdChain: boolean
  operatingHours: WarehouseOperatingHours
  cutoffTime: string
  fulfillmentLeadTimeDays: number
}

export interface UpdateWarehouseInput extends Partial<CreateWarehouseInput> {}

export interface CreateStockTransferInput {
  fromWarehouseId: string
  toWarehouseId: string
  reason: StockTransferReason
  lines: Array<{ skuId: string; skuCode: string; quantity: number; notes: string }>
  estimatedArrival?: string
  carrier?: string
  trackingNumber?: string
  notes: string
  createdBy: string
}

export interface CreateStockAuditInput {
  warehouseId: string
  type: StockAuditType
  scheduledAt: string
  notes: string
  createdBy: string
}

export interface ResolveAlertInput {
  resolutionNotes: string
}

export interface InventoryStats {
  totalSkus: number
  totalWarehouses: number
  totalStockLevels: number
  totalTransfers: number
  totalAudits: number
  totalAlerts: number
  totalMovements: number
  totalValue: number
  bySkuStatus: Record<string, number>
  byWarehouseStatus: Record<string, number>
  byTransferStatus: Record<string, number>
  byAuditStatus: Record<string, number>
  byAlertStatus: Record<string, number>
  byAlertSeverity: Record<string, number>
  activeAlerts: number
  criticalAlerts: number
  unresolvedAlerts: number
  pendingTransfers: number
  inTransitTransfers: number
  lowStockSkus: number
  outOfStockSkus: number
}
