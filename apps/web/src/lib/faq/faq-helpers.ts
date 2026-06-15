import { FAQ_CONFIG } from './faq-config'
import type { FaqLocale, FaqStatus } from './faq-types'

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

export function isValidStatus(s: string): s is FaqStatus { return FAQ_CONFIG.isValidStatus(s) }
export function isValidLocale(l: string): l is FaqLocale { return FAQ_CONFIG.isValidLocale(l) }
export function isValidEmail(e: string): boolean { return FAQ_CONFIG.isValidEmail(e) }
export function isValidCode(c: string): boolean { return FAQ_CONFIG.isValidCode(c) }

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
export function formatStatus(s: FaqStatus): string {
  return { draft: 'Draft', published: 'Published', archived: 'Archived' }[s]
}
export function statusTone(s: FaqStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' {
  return s === 'published' ? 'success' : s === 'draft' ? 'warning' : 'neutral'
}
export function formatLocale(l: FaqLocale): string {
  return { en: 'English', es: 'Spanish', fr: 'French', de: 'German', ja: 'Japanese' }[l]
}
export function formatPercent(value: number): string {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}
export function computeHelpfulRate(helpful: number, notHelpful: number): number {
  const total = helpful + notHelpful
  if (total <= 0) return 0
  return helpful / total
}
export function truncate(text: string, max: number): string {
  if (text.length <= max) return text
  return `${text.slice(0, max - 1)}…`
}
export function searchMatch(item: { question: string; answer: string; tags: string[]; searchKeywords: string[] }, term: string): boolean {
  if (term.trim().length === 0) return true
  const t = term.trim().toLowerCase()
  if (item.question.toLowerCase().includes(t)) return true
  if (item.answer.toLowerCase().includes(t)) return true
  if (item.tags.some((tag) => tag.toLowerCase().includes(t))) return true
  if (item.searchKeywords.some((kw) => kw.toLowerCase().includes(t))) return true
  return false
}
