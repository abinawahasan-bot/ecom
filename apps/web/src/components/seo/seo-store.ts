import { create } from 'zustand'
import type { Redirect, SeoAuditResult } from '@/lib/seo/seo-types'
import { getSeoInitialState, type SeoViewState } from './seo-types'
import { toRedirectView, toAuditView } from './seo-helpers'

interface SeoClientStore {
  state: SeoViewState
  redirects: Redirect[]
  audits: SeoAuditResult[]
  setState: (state: Partial<SeoViewState>) => void
  setRedirects: (redirects: Redirect[]) => void
  addRedirect: (redirect: Redirect) => void
  updateRedirect: (id: string, changes: Partial<Redirect>) => void
  removeRedirect: (id: string) => void
  setAudits: (audits: SeoAuditResult[]) => void
  addAudit: (audit: SeoAuditResult) => void
  reset: () => void
}

export const useSeoStore = create<SeoClientStore>((set) => ({
  state: getSeoInitialState(),
  redirects: [],
  audits: [],
  setState: (partial) => set((s) => ({ state: { ...s.state, ...partial } })),
  setRedirects: (redirects) => set({ redirects }),
  addRedirect: (redirect) => set((s) => ({ redirects: [...s.redirects, redirect] })),
  updateRedirect: (id, changes) => set((s) => ({
    redirects: s.redirects.map((r) => (r.id === id ? { ...r, ...changes } : r)),
  })),
  removeRedirect: (id) => set((s) => ({ redirects: s.redirects.filter((r) => r.id !== id) })),
  setAudits: (audits) => set({ audits }),
  addAudit: (audit) => set((s) => ({ audits: [...s.audits, audit] })),
  reset: () => set({ state: getSeoInitialState(), redirects: [], audits: [] }),
}))
