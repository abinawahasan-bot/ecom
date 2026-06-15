import { PAGES_CONFIG } from './pages-config'
import type { StaticPageSection, StaticPageSectionType, StaticPageStatus, StaticPageTemplate } from './pages-types'

const ALPHANUM = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'

export function generateId(prefix: string): string { return `${prefix}_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}` }
export function nowIso(): string { return new Date().toISOString() }
export function generatePaddedCode(prefix: string, sequence: number, width: number = 6): string { return `${prefix}-${sequence.toString().padStart(width, '0')}` }
export function generateRandomToken(length: number = 6): string { let out = ''; for (let i = 0; i < length; i += 1) out += ALPHANUM[Math.floor(Math.random() * ALPHANUM.length)]; return out }

export function isValidStatus(s: string): s is StaticPageStatus { return PAGES_CONFIG.isValidStatus(s) }
export function isValidTemplate(t: string): t is StaticPageTemplate { return PAGES_CONFIG.isValidTemplate(t) }
export function isValidEmail(e: string): boolean { return PAGES_CONFIG.isValidEmail(e) }
export function isValidSlug(s: string): boolean { return PAGES_CONFIG.isValidSlug(s) }
export function isValidLocale(l: string): boolean { return PAGES_CONFIG.isValidLocale(l) }
export function isValidSectionType(t: string): t is StaticPageSectionType { return (PAGES_CONFIG.sectionTypes as readonly string[]).includes(t) }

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
export function formatStatus(s: StaticPageStatus): string { return { draft: 'Draft', published: 'Published', archived: 'Archived' }[s] }
export function statusTone(s: StaticPageStatus): 'success' | 'info' | 'warning' | 'danger' | 'neutral' { return s === 'published' ? 'success' : s === 'draft' ? 'warning' : 'neutral' }
export function formatTemplate(t: StaticPageTemplate): string { return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatSectionType(t: StaticPageSectionType): string { return t.replace(/_/g, ' ').replace(/\b\w/g, (l) => l.toUpperCase()) }
export function formatPercent(value: number): string { return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%` }
export function truncate(text: string, max: number): string { if (text.length <= max) return text; return `${text.slice(0, max - 1)}…` }
export function wordCount(text: string): number { if (text.trim().length === 0) return 0; return text.trim().split(/\s+/).length }
export function readingTimeMinutes(text: string): number { return Math.max(1, Math.ceil(wordCount(text) / 200)) }
export function sortSections(sections: StaticPageSection[]): StaticPageSection[] { return sections.slice().sort((a, b) => a.order - b.order) }
export function searchMatch(page: { title: string; content: string; excerpt: string; seoKeywords: string[]; searchKeywords: string[] }, term: string): boolean {
  if (term.trim().length === 0) return true
  const t = term.trim().toLowerCase()
  if (page.title.toLowerCase().includes(t)) return true
  if (page.excerpt.toLowerCase().includes(t)) return true
  if (page.content.toLowerCase().includes(t)) return true
  if (page.seoKeywords.some((k) => k.toLowerCase().includes(t))) return true
  if (page.searchKeywords.some((k) => k.toLowerCase().includes(t))) return true
  return false
}
