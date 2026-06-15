import { BLOG_CONFIG } from './blog-config'
import type { BlogCategory, BlogStatus, BlogCommentStatus } from './blog-types'

const ALPHANUMERIC = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string {
  const random = Math.random().toString(36).slice(2, 10)
  return `${prefix}_${Date.now().toString(36)}${random}`
}

export function nowIso(): string {
  return new Date().toISOString()
}

export function addMinutesIso(iso: string, minutes: number): string {
  return new Date(new Date(iso).getTime() + minutes * 60_000).toISOString()
}

export function addDaysIso(iso: string, days: number): string {
  return new Date(new Date(iso).getTime() + days * 86_400_000).toISOString()
}

export function daysBetween(fromIso: string, toIso: string): number {
  return Math.floor((new Date(toIso).getTime() - new Date(fromIso).getTime()) / 86_400_000)
}

export function wordsFromBody(body: string): number {
  return body.trim().length === 0 ? 0 : body.trim().split(/\s+/).length
}

export function estimateReadingMinutes(body: string): number {
  const words = wordsFromBody(body)
  return Math.max(1, Math.ceil(words / BLOG_CONFIG.defaultReadingTimePerWords))
}

export function isValidSlug(slug: string): boolean {
  return /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)
}

export function isValidCategory(c: string): c is BlogCategory {
  return BLOG_CONFIG.isValidCategory(c)
}

export function isValidStatus(s: string): s is BlogStatus {
  return BLOG_CONFIG.isValidStatus(s)
}

export function isValidCommentStatus(s: string): s is BlogCommentStatus {
  return ['pending', 'approved', 'rejected', 'spam'].includes(s)
}

export function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function isPublishedAt(publishedAt: string | undefined, atIso: string): boolean {
  if (!publishedAt) return false
  return new Date(publishedAt).getTime() <= new Date(atIso).getTime()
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

export function formatStatus(s: BlogStatus): string {
  return { draft: 'Draft', scheduled: 'Scheduled', published: 'Published', archived: 'Archived' }[s]
}

export function statusTone(s: BlogStatus): 'success' | 'info' | 'warning' | 'neutral' {
  return s === 'published' ? 'success' : s === 'scheduled' ? 'info' : s === 'archived' ? 'neutral' : 'warning'
}

export function formatCategory(c: BlogCategory): string {
  return c.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase())
}

export function formatCommentStatus(s: BlogCommentStatus): string {
  return { pending: 'Pending', approved: 'Approved', rejected: 'Rejected', spam: 'Spam' }[s]
}

export function commentStatusTone(s: BlogCommentStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'approved' ? 'success' : s === 'pending' ? 'warning' : s === 'spam' ? 'danger' : 'neutral'
}

export function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string {
  return `${prefix}-${sequence.toString().padStart(width, '0')}`
}

export function generateRandomToken(length: number = 8): string {
  let out = ''
  for (let i = 0; i < length; i += 1) {
    out += ALPHANUMERIC[Math.floor(Math.random() * ALPHANUMERIC.length)]
  }
  return out
}

export function summarizeExcerpt(body: string, maxLength: number = BLOG_CONFIG.maxExcerptLength): string {
  const stripped = body.replace(/[#*_>`\-]+/g, ' ').replace(/\s+/g, ' ').trim()
  if (stripped.length <= maxLength) return stripped
  return `${stripped.slice(0, maxLength - 1).trimEnd()}…`
}
