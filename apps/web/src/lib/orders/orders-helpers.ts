import { ORDERS_CONFIG } from './orders-config'
import type { OrderFulfillmentStatus, OrderItemReason, OrderPaymentStatus, OrderStatus, OrderTimelineKind } from './orders-types'

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }
export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string { return `${prefix}-${sequence.toString().padStart(width, '0')}` }
export function isValidStatus(s: string): s is OrderStatus { return ORDERS_CONFIG.isValidStatus(s) }
export function isValidPaymentStatus(s: string): s is OrderPaymentStatus { return ORDERS_CONFIG.isValidPaymentStatus(s) }
export function isValidFulfillmentStatus(s: string): s is OrderFulfillmentStatus { return ORDERS_CONFIG.isValidFulfillmentStatus(s) }
export function isValidItemReason(r: string): r is OrderItemReason { return ORDERS_CONFIG.isValidItemReason(r) }
export function isValidTimelineKind(k: string): k is OrderTimelineKind { return ORDERS_CONFIG.isValidTimelineKind(k) }
export function formatStatus(s: OrderStatus): string { return s.charAt(0).toUpperCase() + s.slice(1).replace(/_/g, ' ') }
export function formatPaymentStatus(s: OrderPaymentStatus): string { return s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatFulfillmentStatus(s: OrderFulfillmentStatus): string { return s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function statusTone(s: OrderStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (s) { case 'delivered': case 'confirmed': return 'success'; case 'processing': case 'shipped': return 'info'; case 'pending': case 'cart': return 'warning'; case 'cancelled': return 'danger'; case 'refunded': case 'returned': return 'neutral'; default: return 'neutral' } }
export function paymentTone(s: OrderPaymentStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (s) { case 'paid': return 'success'; case 'partially_refunded': return 'info'; case 'unpaid': case 'failed': return 'danger'; case 'authorized': return 'warning'; case 'refunded': return 'neutral'; default: return 'neutral' } }
export function fulfillmentTone(s: OrderFulfillmentStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (s) { case 'fulfilled': return 'success'; case 'partially_fulfilled': return 'warning'; case 'unfulfilled': return 'info'; case 'returned': return 'danger'; default: return 'neutral' } }
export function formatCurrency(n: number, currency: string = 'USD'): string { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 2 }).format(n) }
export function formatDate(iso: string | undefined): string { if (!iso) return '—'; const d = new Date(iso); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) }
export function formatDateTime(iso: string | undefined): string { if (!iso) return '—'; const d = new Date(iso); if (Number.isNaN(d.getTime())) return '—'; return d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }) }
export function truncate(text: string, max: number): string { if (text.length <= max) return text; return `${text.slice(0, max - 1)}…` }
void ALPHANUM
