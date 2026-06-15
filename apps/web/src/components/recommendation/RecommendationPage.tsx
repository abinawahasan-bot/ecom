'use client'

import type { JSX } from 'react'
import { CrossSellDetail } from './CrossSellDetail'
import { CrossSellList } from './CrossSellList'
import { HomePagePreview } from './HomePagePreview'
import { HomePageSlotDetail } from './HomePageSlotDetail'
import { HomePageSlotList } from './HomePageSlotList'
import { RecommendationTabBar } from './RecommendationTabBar'
import { SegmentDetail } from './SegmentDetail'
import { SegmentList } from './SegmentList'
import { UpsellCard } from './UpsellCard'
import { useRecommendationStore } from './recommendation-store'
import {
  summarizeTab,
  toCrossSellSuggestionView,
  toHomePageLayoutView,
  toHomePageSlotView,
  toSegmentView,
  toUpsellSuggestionView,
} from './recommendation-helpers'
import {
  recommendationSampleCrossSell,
  recommendationSampleHomePageLayout,
  recommendationSampleSegments,
  recommendationSampleSlots,
  recommendationSampleUpsell,
} from './recommendation-sample-data'
import type { RecommendationTab } from './recommendation-types'

interface RecommendationPageProps {
  initialSegments?: typeof recommendationSampleSegments
  initialCrossSell?: typeof recommendationSampleCrossSell
  initialUpsell?: typeof recommendationSampleUpsell
  initialSlots?: typeof recommendationSampleSlots
  initialLayout?: typeof recommendationSampleHomePageLayout
}

const TAB_LABELS: Record<RecommendationTab, string> = {
  homepage: 'Homepage',
  'cross-sell': 'Cross-sell',
  upsell: 'Upsell',
  segments: 'Segments',
  sets: 'Sets',
}

function buildTabs(state: ReturnType<typeof useRecommendationStore.getState>['state']): Array<{ id: RecommendationTab; label: string; summary: ReturnType<typeof summarizeTab> }> {
  return (['homepage', 'cross-sell', 'upsell', 'segments', 'sets'] as RecommendationTab[]).map((tab) => ({
    id: tab,
    label: TAB_LABELS[tab],
    summary: summarizeTab(state, tab),
  }))
}

export function RecommendationPage({
  initialSegments = recommendationSampleSegments,
  initialCrossSell = recommendationSampleCrossSell,
  initialUpsell = recommendationSampleUpsell,
  initialSlots = recommendationSampleSlots,
  initialLayout = recommendationSampleHomePageLayout,
}: RecommendationPageProps = {}): JSX.Element {
  const state = useRecommendationStore((s) => s.state)
  const setActiveTab = useRecommendationStore((s) => s.setActiveTab)
  const setSegments = useRecommendationStore((s) => s.setSegments)
  const setCrossSell = useRecommendationStore((s) => s.setCrossSell)
  const setUpsell = useRecommendationStore((s) => s.setUpsell)
  const setSlots = useRecommendationStore((s) => s.setSlots)
  const setHomePageLayout = useRecommendationStore((s) => s.setHomePageLayout)
  const selectCrossSell = useRecommendationStore((s) => s.selectCrossSell)
  const selectUpsell = useRecommendationStore((s) => s.selectUpsell)
  const selectSegment = useRecommendationStore((s) => s.selectSegment)
  const selectSlot = useRecommendationStore((s) => s.selectSlot)

  if (!state.hydrated) {
    setSegments(initialSegments)
    setCrossSell(initialCrossSell)
    setUpsell(initialUpsell)
    setSlots(initialSlots)
    setHomePageLayout(initialLayout)
  }

  const segmentViews = Object.values(state.segments).map(toSegmentView)
  const crossSellViews = Object.values(state.crossSellSuggestions).map(toCrossSellSuggestionView)
  const upsellViews = Object.values(state.upsellSuggestions).map(toUpsellSuggestionView)
  const slotViews = Object.values(state.slots).map(toHomePageSlotView)
  const layoutView = state.homePageLayout ? toHomePageLayoutView(state.homePageLayout) : null

  const selectedCrossSell = state.selectedCrossSellId ? crossSellViews.find((c) => c.id === state.selectedCrossSellId) ?? null : null
  const selectedUpsell = state.selectedUpsellId ? upsellViews.find((u) => u.id === state.selectedUpsellId) ?? null : null
  const selectedSegment = state.selectedSegmentId ? segmentViews.find((s) => s.id === state.selectedSegmentId) ?? null : null
  const selectedSlot = state.selectedSlotId ? slotViews.find((s) => s.id === state.selectedSlotId) ?? null : null
  const selectedSegmentCriteria = selectedSegment ? (state.segments[selectedSegment.id]?.criteria ?? []) : []

  const activeUpsell = upsellViews.filter((u) => u.active)

  return (
    <section className="flex min-h-[600px] flex-col" data-testid="recommendation-page" data-active-tab={state.activeTab}>
      <header className="border-b border-stone-200 bg-white px-6 py-5">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500">Recommendations</p>
        <h1 className="text-2xl font-semibold text-stone-900">Cross-sell, upsell & personalized homepage</h1>
        <p className="mt-1 text-sm text-stone-500">
          {slotViews.length} homepage slots · {crossSellViews.length} cross-sell · {upsellViews.length} upsell · {segmentViews.length} segments
        </p>
      </header>
      <RecommendationTabBar active={state.activeTab} onChange={setActiveTab} tabs={buildTabs(state)} />
      <div className="grid flex-1 gap-4 p-6 lg:grid-cols-[2fr_1fr]">
        {state.activeTab === 'homepage' ? (
          <>
            <div className="flex flex-col gap-4">
              <HomePageSlotList slots={slotViews} selectedId={state.selectedSlotId} onSelect={selectSlot} />
              {layoutView ? <HomePagePreview layout={layoutView} onSelectSlot={selectSlot} /> : null}
            </div>
            {selectedSlot ? <HomePageSlotDetail slot={selectedSlot} onClose={() => selectSlot(null)} /> : null}
          </>
        ) : null}
        {state.activeTab === 'cross-sell' ? (
          <>
            <CrossSellList suggestions={crossSellViews} selectedId={state.selectedCrossSellId} onSelect={selectCrossSell} />
            {selectedCrossSell ? <CrossSellDetail suggestion={selectedCrossSell} onClose={() => selectCrossSell(null)} /> : null}
          </>
        ) : null}
        {state.activeTab === 'upsell' ? (
          <>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2" data-testid="upsell-grid">
              {activeUpsell.length === 0 ? (
                <div className="col-span-full rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-upsell">No active upsell suggestions</div>
              ) : (
                activeUpsell.map((u) => (
                  <UpsellCard key={u.id} suggestion={u} onSelect={selectUpsell} />
                ))
              )}
            </div>
            {selectedUpsell ? (
              <aside className="flex flex-col gap-3 rounded-lg border border-stone-200 bg-white p-5 shadow-sm" data-testid="upsell-detail" data-suggestion-id={selectedUpsell.id}>
                <header className="flex items-center justify-between gap-2">
                  <div className="flex flex-col gap-0.5">
                    <span className="font-mono text-xs text-stone-500">{selectedUpsell.suggestionNumber}</span>
                    <h2 className="text-lg font-semibold text-stone-900">{selectedUpsell.sourceSku} → {selectedUpsell.targetSku}</h2>
                  </div>
                  <button type="button" onClick={() => selectUpsell(null)} className="text-xs text-stone-500 hover:text-stone-900">Close</button>
                </header>
                <p className="text-sm text-stone-700">{selectedUpsell.valueProposition}</p>
                <dl className="grid grid-cols-2 gap-3 text-sm">
                  <div><dt className="text-stone-500">Price delta</dt><dd className="font-medium text-stone-900">+{selectedUpsell.priceDeltaLabel}</dd></div>
                  <div><dt className="text-stone-500">Additional value</dt><dd className="font-medium text-stone-900">{selectedUpsell.additionalValueLabel}</dd></div>
                  <div><dt className="text-stone-500">Conversion rate</dt><dd className="font-medium text-stone-900">{selectedUpsell.conversionRateLabel}</dd></div>
                  <div><dt className="text-stone-500">Min tier</dt><dd className="font-medium text-stone-900">{selectedUpsell.minTierLabel}</dd></div>
                </dl>
                {selectedUpsell.hasNotes ? <p className="rounded-md border border-stone-200 bg-stone-50 p-3 text-sm text-stone-700">{selectedUpsell.notes}</p> : null}
              </aside>
            ) : null}
          </>
        ) : null}
        {state.activeTab === 'segments' ? (
          <>
            <SegmentList segments={segmentViews} selectedId={state.selectedSegmentId} onSelect={selectSegment} />
            {selectedSegment ? (
              <SegmentDetail
                segment={selectedSegment}
                criteria={selectedSegmentCriteria}
                onClose={() => selectSegment(null)}
              />
            ) : null}
          </>
        ) : null}
        {state.activeTab === 'sets' ? (
          <div className="col-span-full rounded-md border border-dashed border-stone-300 p-6 text-center text-sm text-stone-500" data-testid="empty-sets">
            Use the homepage tab to see generated sets. {Object.keys(state.sets).length} set(s) tracked in state.
          </div>
        ) : null}
      </div>
    </section>
  )
}
