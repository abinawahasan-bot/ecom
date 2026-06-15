import type { SeoStore, Redirect, SeoAuditResult } from './seo-types'

export function createSeoStore(): SeoStore {
  return {
    redirects: new Map(),
    redirectSequence: 0,
    auditResults: new Map(),
    auditSequence: 0,
  }
}

export function getRedirectById(store: SeoStore, id: string): Redirect | undefined {
  return store.redirects.get(id)
}

export function getRedirectBySource(store: SeoStore, source: string): Redirect | undefined {
  for (const r of store.redirects.values()) {
    if (r.source === source) return r
    if (r.wildcard && source.startsWith(r.source.replace('*', ''))) return r
  }
  return undefined
}

export function listAllRedirects(store: SeoStore): Redirect[] {
  return Array.from(store.redirects.values()).sort((a, b) => a.createdAt.localeCompare(b.createdAt))
}

export function listActiveRedirects(store: SeoStore): Redirect[] {
  return listAllRedirects(store).filter(r => r.active)
}

export function getAuditResult(store: SeoStore, url: string): SeoAuditResult | undefined {
  return store.auditResults.get(url)
}

export function listAllAuditResults(store: SeoStore): SeoAuditResult[] {
  return Array.from(store.auditResults.values())
}

export function nextRedirectSequence(store: SeoStore): number {
  store.redirectSequence += 1
  return store.redirectSequence
}

export function nextAuditSequence(store: SeoStore): number {
  store.auditSequence += 1
  return store.auditSequence
}
