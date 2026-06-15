export type SeoTab = 'overview' | 'redirects' | 'audit' | 'structured'

export interface SeoViewState {
  activeTab: SeoTab
  selectedRedirectId: string | null
  selectedAuditUrl: string | null
  searchTerm: string
}

export const SEO_TABS: { key: SeoTab; label: string }[] = [
  { key: 'overview', label: 'Overview' },
  { key: 'redirects', label: 'Redirects' },
  { key: 'audit', label: 'Audit' },
  { key: 'structured', label: 'Structured Data' },
]

export function getSeoInitialState(): SeoViewState {
  return {
    activeTab: 'overview',
    selectedRedirectId: null,
    selectedAuditUrl: null,
    searchTerm: '',
  }
}

export function reduceSeoState(state: SeoViewState, action: { type: string; payload?: unknown }): SeoViewState {
  switch (action.type) {
    case 'SET_TAB':
      return { ...state, activeTab: action.payload as SeoTab, selectedRedirectId: null, selectedAuditUrl: null }
    case 'SELECT_REDIRECT':
      return { ...state, selectedRedirectId: action.payload as string }
    case 'SELECT_AUDIT':
      return { ...state, selectedAuditUrl: action.payload as string }
    case 'SET_SEARCH':
      return { ...state, searchTerm: action.payload as string }
    default:
      return state
  }
}

export function summarizeTab(state: SeoViewState): string {
  return SEO_TABS.find(t => t.key === state.activeTab)?.label ?? 'Overview'
}
