import { CAMPAIGN_CONFIG } from './campaign-config'
import type { CampaignChannel, CampaignGoal, CampaignStatus, CampaignType } from './campaign-types'

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string {
  return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`
}
export function nowIso(): string {
  return new Date().toISOString()
}
export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string {
  return `${prefix}-${sequence.toString().padStart(width, '0')}`
}
export function generateRandomToken(length: number = 6): string {
  let out = ''
  for (let i = 0; i < length; i += 1) out += ALPHANUM[Math.floor(Math.random() * ALPHANUM.length)]
  return out
}

export function isValidStatus(s: string): s is CampaignStatus { return CAMPAIGN_CONFIG.isValidStatus(s) }
export function isValidChannel(c: string): c is CampaignChannel { return CAMPAIGN_CONFIG.isValidChannel(c) }
export function isValidGoal(g: string): g is CampaignGoal { return CAMPAIGN_CONFIG.isValidGoal(g) }
export function isValidType(t: string): t is CampaignType { return CAMPAIGN_CONFIG.isValidType(t) }
export function isValidEmail(e: string): boolean { return CAMPAIGN_CONFIG.isValidEmail(e) }
export function isValidSlug(s: string): boolean { return CAMPAIGN_CONFIG.isValidSlug(s) }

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
export function formatStatus(s: CampaignStatus): string {
  return { planning: 'Planning', scheduled: 'Scheduled', active: 'Active', paused: 'Paused', completed: 'Completed', cancelled: 'Cancelled', archived: 'Archived' }[s]
}
export function statusTone(s: CampaignStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'active' ? 'success' : s === 'scheduled' ? 'info' : s === 'paused' ? 'warning' : s === 'completed' ? 'neutral' : s === 'cancelled' ? 'danger' : s === 'archived' ? 'neutral' : 'warning'
}
export function formatChannel(c: CampaignChannel): string {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}
export function formatGoal(g: CampaignGoal): string {
  return g.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}
export function formatType(t: CampaignType): string {
  return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}
export function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}
export function formatCurrency(cents: number, currency: string = 'USD'): string {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency }).format(cents / 100)
}
export function computeCtr(clicks: number, impressions: number): number {
  if (impressions <= 0) return 0
  return clicks / impressions
}
export function computeConversionRate(conversions: number, clicks: number): number {
  if (clicks <= 0) return 0
  return conversions / clicks
}
export function computeCpa(spentCents: number, conversions: number): number {
  if (conversions <= 0) return 0
  return spentCents / conversions
}
export function computeRoi(revenueCents: number, spentCents: number): number {
  if (spentCents <= 0) return 0
  return (revenueCents - spentCents) / spentCents
}
export function isInWindow(startAt: string, endAt: string | undefined, atIso: string): boolean {
  if (new Date(startAt).getTime() > new Date(atIso).getTime()) return false
  if (endAt !== undefined && new Date(endAt).getTime() < new Date(atIso).getTime()) return false
  return true
}
