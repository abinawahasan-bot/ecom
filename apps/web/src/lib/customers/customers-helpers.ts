import type { CustomerActivityType, CustomerStatus, CustomerTier } from './customers-types'
import { CUSTOMERS_CONFIG } from './customers-config'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }
export function isValidStatus(s: string): s is CustomerStatus { return CUSTOMERS_CONFIG.isValidStatus(s) }
export function isValidTier(t: string): t is CustomerTier { return CUSTOMERS_CONFIG.isValidTier(t) }
export function isValidActivityType(a: string): a is CustomerActivityType { return CUSTOMERS_CONFIG.isValidActivityType(a) }

export function formatStatus(s: CustomerStatus): string { return s.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatTier(t: CustomerTier): string { return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatActivityType(a: CustomerActivityType): string { return a.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function statusTone(s: CustomerStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (s) { case 'active': return 'success'; case 'inactive': return 'neutral'; case 'blocked': return 'danger'; case 'pending': return 'warning'; default: return 'neutral' } }
export function tierTone(t: CustomerTier): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { switch (t) { case 'vip': case 'platinum': return 'success'; case 'gold': return 'info'; case 'silver': return 'info'; case 'standard': return 'neutral'; default: return 'neutral' } }

export function formatCurrency(amount: number, currency: string = 'USD'): string { try { return new Intl.NumberFormat('en-US', { style: 'currency', currency, minimumFractionDigits: 2 }).format(amount) } catch { return `${currency} ${amount.toFixed(2)}` } }
export function formatNumber(n: number): string { return new Intl.NumberFormat('en-US').format(n) }
export function formatDate(iso?: string): string { if (!iso) return '—'; try { return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' }) } catch { return '—' } }
export function formatDateTime(iso?: string): string { if (!iso) return '—'; try { return new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) } catch { return '—' } }
export function fullName(c: { firstName: string; lastName: string }): string { return `${c.firstName} ${c.lastName}`.trim() }
export function truncate(text: string, n: number): string { return text.length <= n ? text : text.slice(0, n - 1) + '…' }
