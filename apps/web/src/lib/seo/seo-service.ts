import type { SeoStore, Redirect, SeoAuditResult, SeoMeta } from './seo-types'
import { SEO_CONFIG } from './seo-config'
import { RedirectNotFoundError, RedirectCycleError, MetaTooLongError } from './seo-errors'
import { generateId, validateMeta, auditPage, detectRedirectCycle } from './seo-helpers'
import { logSeoEvent } from './seo-events'
import { getRedirectById, nextRedirectSequence, getAuditResult, nextAuditSequence } from './seo-store'

export function createRedirect(store: SeoStore, input: { source: string; target: string; type?: 301 | 302; wildcard?: boolean }): Redirect {
  const existing = Array.from(store.redirects.values()).find(r => r.source === input.source)
  if (existing) throw new Error(`Redirect for source '${input.source}' already exists`)

  if (detectRedirectCycle(Array.from(store.redirects.values()), input.source, input.target)) {
    throw new RedirectCycleError(input.source, input.target)
  }

  const redirect: Redirect = {
    id: generateId(),
    source: input.source,
    target: input.target,
    type: input.type ?? 301,
    wildcard: input.wildcard ?? false,
    active: true,
    count: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }
  store.redirects.set(redirect.id, redirect)
  nextRedirectSequence(store)
  logSeoEvent('redirect_created', { id: redirect.id, source: redirect.source, target: redirect.target })
  return redirect
}

export function updateRedirect(store: SeoStore, id: string, input: Partial<Pick<Redirect, 'source' | 'target' | 'type' | 'wildcard' | 'active'>>): Redirect {
  const existing = getRedirectById(store, id)
  if (!existing) throw new RedirectNotFoundError(id)

  const source = input.source ?? existing.source
  const target = input.target ?? existing.target

  if (detectRedirectCycle(Array.from(store.redirects.values()).filter(r => r.id !== id), source, target)) {
    throw new RedirectCycleError(source, target)
  }

  const updated: Redirect = {
    ...existing,
    source,
    target,
    type: input.type ?? existing.type,
    wildcard: input.wildcard ?? existing.wildcard,
    active: input.active ?? existing.active,
    updatedAt: new Date().toISOString(),
  }
  store.redirects.set(id, updated)
  logSeoEvent('redirect_updated', { id, source: updated.source, target: updated.target })
  return updated
}

export function deleteRedirect(store: SeoStore, id: string): void {
  if (!store.redirects.has(id)) throw new RedirectNotFoundError(id)
  store.redirects.delete(id)
  logSeoEvent('redirect_deleted', { id })
}

export function recordRedirectHit(store: SeoStore, source: string): Redirect | undefined {
  for (const r of store.redirects.values()) {
    if (r.active && (r.source === source || (r.wildcard && source.startsWith(r.source.replace('*', ''))))) {
      r.count += 1
      r.updatedAt = new Date().toISOString()
      store.redirects.set(r.id, r)
      return r
    }
  }
  return undefined
}

export function runSeoAudit(store: SeoStore, url: string, meta: SeoMeta, content: string): SeoAuditResult {
  const result = auditPage(url, meta, content)
  store.auditResults.set(url, result)
  nextAuditSequence(store)
  logSeoEvent('audit_completed', { url, score: result.score, errors: result.errors, warnings: result.warnings })
  return result
}

export function validateMetaTitle(title: string): void {
  const error = validateMeta('title', title)
  if (error) throw new MetaTooLongError('Title', SEO_CONFIG.maxTitleLength, title.length)
}

export function validateMetaDescription(description: string): void {
  const error = validateMeta('description', description)
  if (error) throw new MetaTooLongError('Description', SEO_CONFIG.maxDescriptionLength, description.length)
}

export function validateMetaKeywords(keywords: string[]): void {
  const error = validateMeta('keywords', keywords)
  if (error) throw new MetaTooLongError('Keywords', SEO_CONFIG.maxKeywords, keywords.length)
}
