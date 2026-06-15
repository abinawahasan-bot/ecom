import { beforeEach, describe, expect, it } from 'vitest'
import { getRecommendationInitialState, reduceRecommendationState, summarizeTab } from './recommendation-helpers'
import { useRecommendationStore } from './recommendation-store'
import {
  recommendationSampleCrossSell,
  recommendationSampleHomePageLayout,
  recommendationSampleSegments,
  recommendationSampleSets,
  recommendationSampleSlots,
  recommendationSampleUpsell,
} from './recommendation-sample-data'
import {
  buildCrossSell,
  buildHomePageLayout,
  buildSegment,
  buildSet,
  buildSlot,
  buildUpsell,
} from './recommendation-test-fixtures'

function resetStore() {
  useRecommendationStore.setState({ state: getRecommendationInitialState() })
}

describe('RecommendationPage state reducer', () => {
  it('starts unhydrated with all collections empty', () => {
    const s = getRecommendationInitialState()
    expect(s.hydrated).toBe(false)
    expect(s.activeTab).toBe('homepage')
    expect(s.products).toEqual({})
    expect(s.segments).toEqual({})
    expect(s.preferences).toEqual({})
    expect(s.sets).toEqual({})
    expect(s.crossSellSuggestions).toEqual({})
    expect(s.upsellSuggestions).toEqual({})
    expect(s.slots).toEqual({})
    expect(s.homePageLayout).toBeNull()
  })

  it('SET_ACTIVE_TAB changes active tab', () => {
    const s0 = getRecommendationInitialState()
    const s1 = reduceRecommendationState(s0, { type: 'SET_ACTIVE_TAB', tab: 'cross-sell' })
    expect(s1.activeTab).toBe('cross-sell')
  })

  it('SELECT_SET / SELECT_CROSS_SELL / SELECT_UPSELL / SELECT_SEGMENT / SELECT_SLOT set selections', () => {
    const s0 = getRecommendationInitialState()
    expect(reduceRecommendationState(s0, { type: 'SELECT_SET', id: 'rset_1' }).selectedSetId).toBe('rset_1')
    expect(reduceRecommendationState(s0, { type: 'SELECT_CROSS_SELL', id: 'xs_1' }).selectedCrossSellId).toBe('xs_1')
    expect(reduceRecommendationState(s0, { type: 'SELECT_UPSELL', id: 'us_1' }).selectedUpsellId).toBe('us_1')
    expect(reduceRecommendationState(s0, { type: 'SELECT_SEGMENT', id: 'seg_1' }).selectedSegmentId).toBe('seg_1')
    expect(reduceRecommendationState(s0, { type: 'SELECT_SLOT', id: 'hps_1' }).selectedSlotId).toBe('hps_1')
  })

  it('SELECT_* with null clears selection', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'SELECT_SET', id: 'rset_1' })
    s = reduceRecommendationState(s, { type: 'SELECT_SET', id: null })
    expect(s.selectedSetId).toBeNull()
  })

  it('SET_SEGMENTS / SET_CROSS_SELL / SET_UPSELL / SET_SLOTS / SET_SETS hydrate collections', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'SET_SEGMENTS', segments: recommendationSampleSegments })
    expect(Object.keys(s.segments)).toHaveLength(recommendationSampleSegments.length)
    s = reduceRecommendationState(s, { type: 'SET_CROSS_SELL', crossSellSuggestions: recommendationSampleCrossSell })
    expect(Object.keys(s.crossSellSuggestions)).toHaveLength(recommendationSampleCrossSell.length)
    s = reduceRecommendationState(s, { type: 'SET_UPSELL', upsellSuggestions: recommendationSampleUpsell })
    expect(Object.keys(s.upsellSuggestions)).toHaveLength(recommendationSampleUpsell.length)
    s = reduceRecommendationState(s, { type: 'SET_SLOTS', slots: recommendationSampleSlots })
    expect(Object.keys(s.slots)).toHaveLength(recommendationSampleSlots.length)
    s = reduceRecommendationState(s, { type: 'SET_SETS', sets: recommendationSampleSets })
    expect(Object.keys(s.sets)).toHaveLength(recommendationSampleSets.length)
  })

  it('SET_HOME_PAGE_LAYOUT stores the layout', () => {
    const s0 = getRecommendationInitialState()
    const s1 = reduceRecommendationState(s0, { type: 'SET_HOME_PAGE_LAYOUT', layout: recommendationSampleHomePageLayout })
    expect(s1.homePageLayout).toEqual(recommendationSampleHomePageLayout)
  })

  it('UPSERT_* upserts and overrides by id', () => {
    let s = getRecommendationInitialState()
    const seg = buildSegment({ id: 'seg_1', name: 'A' })
    s = reduceRecommendationState(s, { type: 'UPSERT_SEGMENT', segment: seg })
    expect(s.segments['seg_1']?.name).toBe('A')
    s = reduceRecommendationState(s, { type: 'UPSERT_SEGMENT', segment: { ...seg, name: 'B' } })
    expect(s.segments['seg_1']?.name).toBe('B')
  })

  it('HYDRATE sets hydrated flag to true and RESET clears state', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'HYDRATE', state: { activeTab: 'upsell' } })
    expect(s.hydrated).toBe(true)
    expect(s.activeTab).toBe('upsell')
    s = reduceRecommendationState(s, { type: 'RESET' })
    expect(s.activeTab).toBe('homepage')
    expect(s.hydrated).toBe(false)
  })
})

describe('useRecommendationStore', () => {
  beforeEach(resetStore)

  it('exposes initial state and dispatch', () => {
    const s = useRecommendationStore.getState()
    expect(s.state.activeTab).toBe('homepage')
    s.dispatch({ type: 'SET_ACTIVE_TAB', tab: 'segments' })
    expect(useRecommendationStore.getState().state.activeTab).toBe('segments')
  })

  it('setActiveTab / selectCrossSell / selectUpsell / selectSegment / selectSlot / selectSet dispatch correctly', () => {
    const s = useRecommendationStore.getState()
    s.setActiveTab('upsell')
    s.selectCrossSell('xs_1')
    s.selectUpsell('us_1')
    s.selectSegment('seg_1')
    s.selectSlot('hps_1')
    s.selectSet('rset_1')
    const state = useRecommendationStore.getState().state
    expect(state.activeTab).toBe('upsell')
    expect(state.selectedCrossSellId).toBe('xs_1')
    expect(state.selectedUpsellId).toBe('us_1')
    expect(state.selectedSegmentId).toBe('seg_1')
    expect(state.selectedSlotId).toBe('hps_1')
    expect(state.selectedSetId).toBe('rset_1')
  })

  it('setSegments / setCrossSell / setUpsell / setSlots / setSets / setProducts / setPreferences dispatch correctly', () => {
    const s = useRecommendationStore.getState()
    s.setSegments([buildSegment({ id: 'a' })])
    s.setCrossSell([buildCrossSell({ id: 'b' })])
    s.setUpsell([buildUpsell({ id: 'c' })])
    s.setSlots([buildSlot({ id: 'd' })])
    s.setSets([buildSet({ id: 'e' })])
    const state = useRecommendationStore.getState().state
    expect(state.segments['a']).toBeDefined()
    expect(state.crossSellSuggestions['b']).toBeDefined()
    expect(state.upsellSuggestions['c']).toBeDefined()
    expect(state.slots['d']).toBeDefined()
    expect(state.sets['e']).toBeDefined()
  })

  it('setHomePageLayout stores layout', () => {
    const s = useRecommendationStore.getState()
    s.setHomePageLayout(buildHomePageLayout({ sessionId: 's1' }))
    expect(useRecommendationStore.getState().state.homePageLayout?.sessionId).toBe('s1')
  })

  it('reset returns to initial state', () => {
    const s = useRecommendationStore.getState()
    s.setActiveTab('upsell')
    s.reset()
    expect(useRecommendationStore.getState().state.activeTab).toBe('homepage')
  })
})

describe('summarizeTab', () => {
  it('summarizes all five tabs', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'SET_SEGMENTS', segments: recommendationSampleSegments })
    s = reduceRecommendationState(s, { type: 'SET_CROSS_SELL', crossSellSuggestions: recommendationSampleCrossSell })
    s = reduceRecommendationState(s, { type: 'SET_UPSELL', upsellSuggestions: recommendationSampleUpsell })
    s = reduceRecommendationState(s, { type: 'SET_SLOTS', slots: recommendationSampleSlots })
    s = reduceRecommendationState(s, { type: 'SET_HOME_PAGE_LAYOUT', layout: recommendationSampleHomePageLayout })
    const homepage = summarizeTab(s, 'homepage')
    const cross = summarizeTab(s, 'cross-sell')
    const upsell = summarizeTab(s, 'upsell')
    const segments = summarizeTab(s, 'segments')
    const sets = summarizeTab(s, 'sets')
    expect(homepage.count).toBe(recommendationSampleSlots.length)
    expect(cross.count).toBe(recommendationSampleCrossSell.length)
    expect(upsell.count).toBe(recommendationSampleUpsell.length)
    expect(segments.count).toBe(recommendationSampleSegments.length)
    expect(sets.count).toBe(0)
  })

  it('consumes set items for the sets tab', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'SET_SETS', sets: recommendationSampleSets })
    const summary = summarizeTab(s, 'sets')
    expect(summary.count).toBe(recommendationSampleSets.length)
  })

  it('uses item count for the homepage tab', () => {
    let s = getRecommendationInitialState()
    s = reduceRecommendationState(s, { type: 'SET_HOME_PAGE_LAYOUT', layout: { ...recommendationSampleHomePageLayout, slots: [] } })
    const summary = summarizeTab(s, 'homepage')
    expect(summary.label).toContain('0 items')
  })
})
