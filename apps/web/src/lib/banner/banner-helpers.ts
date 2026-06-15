import { BANNER_CONFIG } from './banner-config'
import type { BannerAudience, BannerPlacement, BannerStatus, BannerType } from './banner-types'

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string {
  return `${prefix}-${sequence.toString().padStart(width, '0')}`
}

export function generateRandomToken(length: number = 8): string {
  let out = ''
  for (let i = 0; i < length; i += 1) out += ALPHANUMERIC[Math.floor(Math.random() * ALPHANUMERIC.length)]
  return out
}

export function isValidPlacement(p: string): p is BannerPlacement {
  return BANNER_CONFIG.isValidPlacement(p)
}

export function isValidType(t: string): t is BannerType {
  return BANNER_CONFIG.isValidType(t)
}

export function isValidStatus(s: string): s is BannerStatus {
  return BANNER_CONFIG.isValidStatus(s)
}

export function isValidAudience(a: string): a is BannerAudience {
  return BANNER_CONFIG.isValidAudience(a)
}

export function isValidColor(c: string): boolean {
  return BANNER_CONFIG.isValidColor(c)
}

export function isValidUrl(u: string): boolean {
  return BANNER_CONFIG.isValidUrl(u)
}

export function isInWindow(startsAt: string | undefined, endsAt: string | undefined, atIso: string): boolean {
  if (startsAt !== undefined && new Date(startsAt).getTime() > new Date(atIso).getTime()) return false
  if (endsAt !== undefined && new Date(endsAt).getTime() < new Date(atIso).getTime()) return false
  return true
}

export function formatDate(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(iso: string | undefined): string {
  if (!iso) return '—'
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return '—'
  return d.toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function formatStatus(s: BannerStatus): string {
  return { draft: 'Draft', scheduled: 'Scheduled', active: 'Active', paused: 'Paused', expired: 'Expired', archived: 'Archived' }[s]
}

export function statusTone(s: BannerStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'active' ? 'success' : s === 'scheduled' ? 'info' : s === 'paused' ? 'warning' : s === 'expired' || s === 'archived' ? 'neutral' : 'warning'
}

export function formatPlacement(p: BannerPlacement): string {
  return p.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export function formatType(t: BannerType): string {
  return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export function formatAudience(a: BannerAudience): string {
  return a.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

export function computeClickThroughRate(clickCount: number, viewCount: number): number {
  if (viewCount <= 0) return 0
  return clickCount / viewCount
}

export function computeConversionRate(conversionCount: number, viewCount: number): number {
  if (viewCount <= 0) return 0
  return conversionCount / viewCount
}
