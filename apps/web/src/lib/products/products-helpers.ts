import type { ProductStatus, ProductType, ProductVisibility } from './products-types'
import { PRODUCTS_CONFIG } from './products-config'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function generateSlug(name: string): string { return name.toLowerCase().trim().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '').slice(0, 80) }
export function nowIso(): string { return new Date().toISOString() }
export function isValidStatus(s: string): s is ProductStatus { return PRODUCTS_CONFIG.isValidStatus(s) }
export function isValidVisibility(v: string): v is ProductVisibility { return PRODUCTS_CONFIG.isValidVisibility(v) }
export function isValidType(t: string): t is ProductType { return PRODUCTS_CONFIG.isValidType(t) }

export function formatStatus(s: ProductStatus): string { return s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatVisibility(v: ProductVisibility): string { return v.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatType(t: ProductType): string { return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function statusTone(s: ProductStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (s) { case 'active': return 'success'; case 'draft': return 'neutral'; case 'archived': return 'warning'; case 'out_of_stock': return 'warning'; case 'discontinued': return 'danger'; default: return 'neutral' } }
export function visibilityTone(v: ProductVisibility): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (v) { case 'visible': return 'success'; case 'hidden': return 'warning'; case 'catalog_only': return 'info'; case 'search_only': return 'info'; default: return 'neutral' } }

export function formatCurrency(amount: number, currency: string = 'USD'): string { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount) } catch { return `${currency} ${amount.toFixed(2)}` } }
export function formatNumber(n: number): string { return new Intl.NumberFormat('en-US').format(n) }
export function formatDate(iso?: string): string { if (!iso) return '—'; try { return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) } catch { return '—' } }
export function formatDateTime(iso?: string): string { if (!iso) return '—'; try { return new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return '—' } }
export function truncate(text: string, n: number): string { return text.length <= n ? text : text.slice(0, n - 1) + '…' }
