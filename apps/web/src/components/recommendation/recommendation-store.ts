'use client'

import { create } from 'zustand'
import { persist, createJSONStorage } from 'zustand/middleware'
import { getRecommendationInitialState, reduceRecommendationState } from './recommendation-helpers'
import type { RecommendationAction, RecommendationState, RecommendationTab } from './recommendation-types'

interface RecommendationStoreApi {
  state: RecommendationState
  dispatch: (action: RecommendationAction) => void
  setActiveTab: (tab: RecommendationTab) => void
  selectSet: (id: string | null) => void
  selectCrossSell: (id: string | null) => void
  selectUpsell: (id: string | null) => void
  selectSegment: (id: string | null) => void
  selectSlot: (id: string | null) => void
  setProducts: (products: RecommendationState['products'][string][]) => void
  setSegments: (segments: RecommendationState['segments'][string][]) => void
  setPreferences: (preferences: RecommendationState['preferences'][string][]) => void
  setSets: (sets: RecommendationState['sets'][string][]) => void
  setCrossSell: (crossSell: RecommendationState['crossSellSuggestions'][string][]) => void
  setUpsell: (upsell: RecommendationState['upsellSuggestions'][string][]) => void
  setSlots: (slots: RecommendationState['slots'][string][]) => void
  setHomePageLayout: (layout: NonNullable<RecommendationState['homePageLayout']>) => void
  reset: () => void
}

export const useRecommendationStore = create<RecommendationStoreApi>()(
  persist(
    (set) => ({
      state: getRecommendationInitialState(),
      dispatch: (action) => set((s) => ({ state: reduceRecommendationState(s.state, action) })),
      setActiveTab: (tab) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_ACTIVE_TAB', tab }) })),
      selectSet: (id) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SELECT_SET', id }) })),
      selectCrossSell: (id) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SELECT_CROSS_SELL', id }) })),
      selectUpsell: (id) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SELECT_UPSELL', id }) })),
      selectSegment: (id) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SELECT_SEGMENT', id }) })),
      selectSlot: (id) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SELECT_SLOT', id }) })),
      setProducts: (products) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_PRODUCTS', products }) })),
      setSegments: (segments) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_SEGMENTS', segments }) })),
      setPreferences: (preferences) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_PREFERENCES', preferences }) })),
      setSets: (sets) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_SETS', sets }) })),
      setCrossSell: (crossSell) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_CROSS_SELL', crossSellSuggestions: crossSell }) })),
      setUpsell: (upsell) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_UPSELL', upsellSuggestions: upsell }) })),
      setSlots: (slots) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_SLOTS', slots }) })),
      setHomePageLayout: (layout) => set((s) => ({ state: reduceRecommendationState(s.state, { type: 'SET_HOME_PAGE_LAYOUT', layout }) })),
      reset: () => set({ state: getRecommendationInitialState() }),
    }),
    {
      name: 'meridian.recommendation.v1',
      storage: createJSONStorage(() => (typeof window === 'undefined' ? memoryStorage() : window.localStorage)),
      partialize: (s) => ({ state: s.state }),
    },
  ),
)

function memoryStorage(): Storage {
  const map = new Map<string, string>()
  return {
    getItem: (k: string) => map.get(k) ?? null,
    setItem: (k: string, v: string) => { map.set(k, v) },
    removeItem: (k: string) => map.delete(k),
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    get length() { return map.size },
  }
}
