import type { Redirect, SeoAuditResult } from '@/lib/seo/seo-types'

export function toRedirectView(r: Redirect) {
  return {
    id: r.id,
    source: r.source,
    target: r.target,
    type: r.type,
    wildcard: r.wildcard,
    active: r.active,
    count: r.count,
    createdAt: formatDate(r.createdAt),
    updatedAt: formatDate(r.updatedAt),
  }
}

export function toAuditView(a: SeoAuditResult) {
  return {
    url: a.url,
    score: a.score,
    grade: scoreGrade(a.score),
    checks: a.checks,
    warnings: a.warnings,
    errors: a.errors,
  }
}

export function scoreGrade(score: number): 'excellent' | 'good' | 'needs-work' | 'poor' {
  if (score >= 90) return 'excellent'
  if (score >= 70) return 'good'
  if (score >= 50) return 'needs-work'
  return 'poor'
}

export function scoreTone(score: number): 'success' | 'info' | 'warning' | 'danger' {
  if (score >= 90) return 'success'
  if (score >= 70) return 'info'
  if (score >= 50) return 'warning'
  return 'danger'
}

export function statusBadgeTone(status: 'pass' | 'warn' | 'fail'): string {
  switch (status) {
    case 'pass': return 'bg-emerald-100 text-emerald-800'
    case 'warn': return 'bg-amber-100 text-amber-800'
    case 'fail': return 'bg-rose-100 text-rose-800'
  }
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
}

export function formatDateTime(iso: string): string {
  return new Date(iso).toLocaleString('en-US', { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export function searchFilter(items: Array<{ source: string; target: string }>, term: string) {
  const t = term.toLowerCase()
  return items.filter(i => i.source.toLowerCase().includes(t) || i.target.toLowerCase().includes(t))
}
