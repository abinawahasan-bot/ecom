import type { OrderView } from './orders-types'
import { ToneBadge } from './ToneBadge'
import { buildKpisFromView, OrderKpiCard, OrderKpiGrid } from './OrdersKpiCard'
import { buildOrderActions } from './orders-types'

export function OrderListPanel({ orders, onSelect, selectedId }: { orders: OrderView[]; onSelect: (id: string) => void; selectedId: string | null }) {
  if (orders.length === 0) return <div data-testid="empty-orders" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No orders to display</div>
  return (
    <div data-testid="orders-list-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {orders.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onSelect(o.id)}
          data-testid="orders-list-row"
          data-order-id={o.id}
          data-selected={o.id === selectedId}
          style={{
            display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr 1fr', gap: 12, alignItems: 'center',
            padding: 12, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 10, textAlign: 'left',
            background: o.id === selectedId ? 'var(--color-row-selected, #f5f7ff)' : 'transparent', cursor: 'pointer',
          }}
        >
          <span style={{ fontWeight: 600 }}>{o.orderNumber}</span>
          <span>{o.customerName}</span>
          <ToneBadge label={o.statusLabel} tone={o.statusTone} testId={`order-status-${o.id}`} />
          <span>{o.formattedTotal}</span>
          <ToneBadge label={o.paymentStatusLabel} tone={o.paymentTone} testId={`order-payment-${o.id}`} />
        </button>
      ))}
    </div>
  )
}

export function OrderDetailPanel({ order, onAction }: { order: OrderView; onAction: (action: string) => void }) {
  return (
    <div data-testid="orders-detail-panel" data-order-id={order.id} style={{ display: 'flex', flexDirection: 'column', gap: 16, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 12 }}>
        <div>
          <h2 data-testid="orders-detail-title" style={{ margin: 0, fontSize: 20 }}>{order.orderNumber}</h2>
          <p style={{ margin: '4px 0 0 0', color: 'var(--color-text-muted, #6b7280)' }}>{order.customerName} · {order.customerEmail}</p>
        </div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          <ToneBadge label={order.statusLabel} tone={order.statusTone} testId="orders-detail-status" />
          <ToneBadge label={order.paymentStatusLabel} tone={order.paymentTone} testId="orders-detail-payment" />
          <ToneBadge label={order.fulfillmentStatusLabel} tone={order.fulfillmentTone} testId="orders-detail-fulfillment" />
        </div>
      </div>
      <OrderKpiGrid kpis={buildKpisFromView(order)} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }} data-testid="orders-detail-actions">
        {buildOrderActions(order).map((a) => (
          <button key={a.key} type="button" data-testid={`order-action-${a.key}`} onClick={() => onAction(a.key)} style={{ padding: '6px 12px', borderRadius: 8, border: '1px solid var(--color-border, #e5e7eb)', background: 'transparent', cursor: 'pointer' }}>{a.label}</button>
        ))}
      </div>
    </div>
  )
}

export function OrderTimelinePanel({ order }: { order: OrderView }) {
  if (order.timeline.length === 0) return <div data-testid="empty-timeline" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No timeline events</div>
  return (
    <div data-testid="orders-timeline-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {order.timelineViews.map((e) => (
        <div key={e.id} data-testid="orders-timeline-row" style={{ display: 'grid', gridTemplateColumns: '160px 1fr', gap: 12, padding: 10, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
          <span style={{ color: 'var(--color-text-muted, #6b7280)', fontSize: 12 }}>{e.formattedAt}</span>
          <span><strong>{e.kindLabel}</strong> · {e.description} <em>by {e.actor}</em></span>
        </div>
      ))}
    </div>
  )
}

export function OrderItemsPanel({ order }: { order: OrderView }) {
  if (order.items.length === 0) return <div data-testid="empty-items" style={{ padding: 24, textAlign: 'center', color: 'var(--color-text-muted, #6b7280)' }}>No items</div>
  return (
    <div data-testid="orders-items-panel" style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {order.itemViews.map((i) => (
        <div key={i.id} data-testid="orders-items-row" style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 12, padding: 10, border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8 }}>
          <span><strong>{i.name}</strong> <em style={{ color: 'var(--color-text-muted, #6b7280)' }}>{i.sku}</em></span>
          <span>Qty {i.quantity}</span>
          <span>{i.formattedUnitPrice}</span>
          <span style={{ fontWeight: 600 }}>{i.formattedTotalPrice}</span>
          <ToneBadge label={i.reasonLabel} tone="info" testId={`item-reason-${i.id}`} />
        </div>
      ))}
    </div>
  )
}

export function OrderAddressesPanel({ order }: { order: OrderView }) {
  return (
    <div data-testid="orders-addresses-panel" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
      <div data-testid="shipping-address" style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Shipping</h3>
        <div>{order.shippingAddress.fullName}</div>
        <div>{order.shippingAddress.line1}{order.shippingAddress.line2 ? `, ${order.shippingAddress.line2}` : ''}</div>
        <div>{order.shippingAddress.city}, {order.shippingAddress.postalCode}</div>
        <div>{order.shippingAddress.country}</div>
      </div>
      <div data-testid="billing-address" style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 8, padding: 12 }}>
        <h3 style={{ marginTop: 0 }}>Billing</h3>
        <div>{order.billingAddress.fullName}</div>
        <div>{order.billingAddress.line1}{order.billingAddress.line2 ? `, ${order.billingAddress.line2}` : ''}</div>
        <div>{order.billingAddress.city}, {order.billingAddress.postalCode}</div>
        <div>{order.billingAddress.country}</div>
      </div>
    </div>
  )
}

export function OrderSummaryPanel({ summary }: { summary: { totalOrders: number; formattedRevenue: string; pendingCount: number; paidCount: number; shippedCount: number; deliveredCount: number; cancelledCount: number; refundedCount: number; returnedCount: number; formattedAov: string; summary: string; tone: 'success' | 'info' | 'warning' | 'danger' | 'neutral' } }) {
  return (
    <div data-testid="orders-summary" style={{ border: '1px solid var(--color-border, #e5e7eb)', borderRadius: 12, padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h2 style={{ margin: 0, fontSize: 18 }}>Orders Overview</h2>
        <ToneBadge label={summary.tone} tone={summary.tone} testId="orders-summary-tone" />
      </div>
      <p data-testid="orders-summary-text" style={{ margin: 0, color: 'var(--color-text-muted, #6b7280)' }}>{summary.summary}</p>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 8 }} data-testid="orders-summary-counts">
        <span data-testid="summary-pending">Pending: {summary.pendingCount}</span>
        <span data-testid="summary-paid">Paid: {summary.paidCount}</span>
        <span data-testid="summary-shipped">Shipped: {summary.shippedCount}</span>
        <span data-testid="summary-delivered">Delivered: {summary.deliveredCount}</span>
      </div>
    </div>
  )
}

export const OrderKpiCardPanel = OrderKpiCard
