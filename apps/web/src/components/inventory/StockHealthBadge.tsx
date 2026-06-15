'use client'
import { badgeTone, computeStockHealth } from './inventory-ui-helpers'

export function StockHealthBadge({ available, reorderPoint, safetyStock }: { available: number; reorderPoint: number; safetyStock: number }) {
  const h = computeStockHealth(available, reorderPoint, safetyStock)
  return <span data-testid="stock-health-badge" data-tone={h.tone} style={badgeTone(h.tone)}>{h.label}</span>
}
