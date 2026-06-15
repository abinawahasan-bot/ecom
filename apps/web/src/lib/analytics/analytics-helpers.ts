import { ANALYTICS_CONFIG } from './analytics-config'
import type { AnalyticsChannel, AnalyticsDevice, AnalyticsGoal, AnalyticsMetric, AnalyticsPeriod } from './analytics-types'

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }
export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string { return `${prefix}-${sequence.toString().padStart(width, '0')}` }
export function isValidMetric(m: string): m is AnalyticsMetric { return ANALYTICS_CONFIG.isValidMetric(m) }
export function isValidPeriod(p: string): p is AnalyticsPeriod { return ANALYTICS_CONFIG.isValidPeriod(p) }
export function isValidChannel(c: string): c is AnalyticsChannel { return ANALYTICS_CONFIG.isValidChannel(c) }
export function isValidDevice(d: string): d is AnalyticsDevice { return ANALYTICS_CONFIG.isValidDevice(d) }
export function isValidGoal(g: string): g is AnalyticsGoal { return ANALYTICS_CONFIG.isValidGoal(g) }

export function formatMetric(m: AnalyticsMetric): string { return m.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatPeriod(p: AnalyticsPeriod): string { return p.charAt(0).toUpperCase() + p.slice(1) }
export function formatChannel(c: AnalyticsChannel): string { return c.charAt(0).toUpperCase() + c.slice(1) }
export function formatDevice(d: AnalyticsDevice): string { return d.charAt(0).toUpperCase() + d.slice(1) }
export function formatGoal(g: AnalyticsGoal): string { return g.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }

export function formatNumber(n: number): string { return n.toLocaleString('en-US') }
export function formatCurrency(n: number, currency: string = 'USD'): string { return new Intl.NumberFormat('en-US', { style: 'currency', currency, maximumFractionDigits: 0 }).format(n) }
export function formatPercent(value: number): string { return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }
export function formatDelta(change: number): string { return `${change >= 0 ? '+' : ''}${(change * 100).toFixed(1)}%` }

export function changeTone(change: number): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  if (change > 0.05) return 'success'
  if (change > 0) return 'info'
  if (change === 0) return 'neutral'
  if (change > -0.05) return 'warning'
  return 'danger'
}
export function changeDirection(change: number): 'up' | 'down' | 'flat' { return change > 0 ? 'up' : change < 0 ? 'down' : 'flat' }

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}
export function truncate(text: string, max: number): string { if (text.length <= max) return text; return `${text.slice(0, max - 1)}…` }
void ALPHANUM
