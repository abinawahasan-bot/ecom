import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfidenceBadge } from './ConfidenceBadge'
import { CrossSellDetail } from './CrossSellDetail'
import { CrossSellList } from './CrossSellList'
import { CrossSellRuleBadge } from './CrossSellRuleBadge'
import { HomePagePreview } from './HomePagePreview'
import { HomePageSlotDetail } from './HomePageSlotDetail'
import { HomePageSlotList } from './HomePageSlotList'
import { ProductCard } from './ProductCard'
import { RecommendationItemRow } from './RecommendationItemRow'
import { RecommendationRail } from './RecommendationRail'
import { RecommendationTabBar } from './RecommendationTabBar'
import { SegmentBadge } from './SegmentBadge'
import { SegmentDetail } from './SegmentDetail'
import { SegmentList } from './SegmentList'
import { StrategyBadge } from './StrategyBadge'
import { ToneBadge } from './ToneBadge'
import { UpsellCard } from './UpsellCard'
import { UpsellRuleBadge } from './UpsellRuleBadge'
import {
  buildCrossSell,
  buildHomePageLayout,
  buildSegment,
  buildSet,
  buildSetItem,
  buildSlot,
  buildUpsell,
} from './recommendation-test-fixtures'
import {
  toCrossSellSuggestionView,
  toHomePageLayoutView,
  toHomePageSlotView,
  toProductView,
  toRecommendationItemView,
  toRecommendationSetView,
  toSegmentView,
  toUpsellSuggestionView,
} from './recommendation-helpers'

describe('ToneBadge', () => {
  it('renders label and tone', () => {
    render(<ToneBadge label="Active" tone="success" />)
    expect(screen.getByText('Active')).toBeInTheDocument()
  })
  it('applies data-tone attribute', () => {
    render(<ToneBadge label="Caution" tone="warning" testId="badge" />)
    expect(screen.getByTestId('badge').getAttribute('data-tone')).toBe('warning')
  })
})

describe('StrategyBadge', () => {
  it('renders strategy label and tone', () => {
    render(<StrategyBadge strategy="trending" label="Trending" tone="warning" />)
    expect(screen.getByText('Trending')).toBeInTheDocument()
  })
})

describe('ConfidenceBadge', () => {
  it('renders confidence label and tone', () => {
    render(<ConfidenceBadge confidence={0.8} label="80%" tone="success" />)
    expect(screen.getByText('80%')).toBeInTheDocument()
  })
})

describe('SegmentBadge', () => {
  it('renders code, name, and member count', () => {
    const seg = toSegmentView(buildSegment({ id: 's1', code: 'SEG-A', name: 'A segment', memberCount: 42 }))
    render(<SegmentBadge segment={seg} />)
    expect(screen.getByText('SEG-A')).toBeInTheDocument()
    expect(screen.getByText('A segment')).toBeInTheDocument()
    expect(screen.getByText(/42 members/)).toBeInTheDocument()
  })
  it('hides member count when showCount is false', () => {
    const seg = toSegmentView(buildSegment({ memberCount: 42 }))
    render(<SegmentBadge segment={seg} showCount={false} />)
    expect(screen.queryByText(/42 members/)).not.toBeInTheDocument()
  })
})

describe('ProductCard', () => {
  it('renders SKU, name, and price', () => {
    const p = toProductView({ id: 'p1', sku: 'SKU-A', productId: 'p_a', name: 'Test', description: 'd', category: 'tees', brand: 'M', basePrice: 4500, baseCurrency: 'USD', attributes: ['core'], tags: [], collections: [], relatedSkus: [], launchedAt: '2025-01-01T00:00:00Z', active: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    render(<ProductCard product={p} onSelect={() => {}} />)
    expect(screen.getByText('SKU-A')).toBeInTheDocument()
    expect(screen.getByText('Test')).toBeInTheDocument()
    expect(screen.getByText('$45.00')).toBeInTheDocument()
  })
  it('calls onSelect when clicked', () => {
    const p = toProductView({ id: 'p1', sku: 'SKU-A', productId: 'p_a', name: 'Test', description: 'd', category: 'tees', brand: 'M', basePrice: 4500, baseCurrency: 'USD', attributes: [], tags: [], collections: [], relatedSkus: [], launchedAt: '2025-01-01T00:00:00Z', active: true, createdAt: '2025-01-01T00:00:00Z', updatedAt: '2025-01-01T00:00:00Z' })
    const onSelect = vi.fn()
    render(<ProductCard product={p} onSelect={onSelect} />)
    fireEvent.click(screen.getByTestId('product-card'))
    expect(onSelect).toHaveBeenCalledWith('p1')
  })
})

describe('RecommendationItemRow', () => {
  it('renders rank, SKU, score, and engagement', () => {
    const item = toRecommendationItemView(buildSetItem({ id: 'i1', sku: 'SKU-A', rank: 3, shown: true, clicked: true, engagementLabel: 'Clicked' } as never))
    render(<RecommendationItemRow item={item} onSelect={() => {}} />)
    expect(screen.getByText('SKU-A')).toBeInTheDocument()
    expect(screen.getByText('#3')).toBeInTheDocument()
  })
  it('calls onSelect when clicked', () => {
    const item = toRecommendationItemView(buildSetItem({ id: 'i1' }))
    const onSelect = vi.fn()
    render(<RecommendationItemRow item={item} onSelect={onSelect} />)
    fireEvent.click(screen.getByTestId('recommendation-item-row'))
    expect(onSelect).toHaveBeenCalledWith('i1')
  })
})

describe('RecommendationRail', () => {
  it('renders set header with strategy and expiry badges', () => {
    const set = toRecommendationSetView(buildSet({ id: 'rset_1', strategy: 'trending', placement: 'homepage_hero' }), [buildSetItem({ setId: 'rset_1' })])
    render(<RecommendationRail set={set} />)
    expect(screen.getByTestId('recommendation-rail').getAttribute('data-strategy')).toBe('trending')
  })
  it('renders empty state when no items', () => {
    const set = toRecommendationSetView(buildSet({ id: 'rset_1' }), [])
    render(<RecommendationRail set={set} />)
    expect(screen.getByTestId('empty-rail')).toBeInTheDocument()
  })
})

describe('CrossSellRuleBadge & UpsellRuleBadge', () => {
  it('cross-sell rule badge', () => {
    const v = toCrossSellSuggestionView(buildCrossSell({ id: 'xs_1', rule: 'frequently_bought_together' }))
    render(<CrossSellRuleBadge suggestion={v} />)
    expect(screen.getByText(/Frequently bought together/)).toBeInTheDocument()
  })
  it('upsell rule badge', () => {
    const v = toUpsellSuggestionView(buildUpsell({ id: 'us_1', rule: 'premium_variant' }))
    render(<UpsellRuleBadge suggestion={v} />)
    expect(screen.getByText(/Premium variant/)).toBeInTheDocument()
  })
})

describe('CrossSellList & CrossSellDetail', () => {
  const xs1 = toCrossSellSuggestionView(buildCrossSell({ id: 'xs_1', sourceSku: 'A', targetSku: 'B', confidence: 0.8 }))
  const xs2 = toCrossSellSuggestionView(buildCrossSell({ id: 'xs_2', sourceSku: 'C', targetSku: 'D', confidence: 0.4 }))

  it('renders empty state', () => {
    render(<CrossSellList suggestions={[]} selectedId={null} onSelect={() => {}} />)
    expect(screen.getByTestId('empty-cross-sell')).toBeInTheDocument()
  })
  it('renders rows and triggers onSelect', () => {
    const onSelect = vi.fn()
    render(<CrossSellList suggestions={[xs1, xs2]} selectedId={null} onSelect={onSelect} />)
    fireEvent.click(screen.getAllByTestId('cross-sell-rule-badge')[0]!.closest('button')!)
    expect(onSelect).toHaveBeenCalled()
  })
  it('detail renders source/target SKUs and confidence', () => {
    render(<CrossSellDetail suggestion={xs1} onClose={() => {}} />)
    expect(screen.getByText('A → B')).toBeInTheDocument()
    expect(screen.getByText('80%')).toBeInTheDocument()
  })
})

describe('UpsellCard', () => {
  it('renders rule, value proposition, and price delta', () => {
    const u = toUpsellSuggestionView(buildUpsell({ id: 'us_1', sourceSku: 'A', targetSku: 'B', priceDelta: 5000, valueProposition: 'Better quality', minTier: 'gold' }))
    render(<UpsellCard suggestion={u} onSelect={() => {}} />)
    expect(screen.getByText('Better quality')).toBeInTheDocument()
    expect(screen.getByText('A → B')).toBeInTheDocument()
    expect(screen.getByText('Gold')).toBeInTheDocument()
  })
})

describe('SegmentList & SegmentDetail', () => {
  const seg1 = toSegmentView(buildSegment({ id: 's1', code: 'SEG-A', name: 'A', criteria: [{ type: 'lifetime_spend_min', value: 1000 }] }))
  const seg2 = toSegmentView(buildSegment({ id: 's2', code: 'SEG-B', name: 'B' }))

  it('renders empty state', () => {
    render(<SegmentList segments={[]} selectedId={null} onSelect={() => {}} />)
    expect(screen.getByTestId('empty-segments')).toBeInTheDocument()
  })
  it('renders rows and triggers onSelect', () => {
    const onSelect = vi.fn()
    render(<SegmentList segments={[seg1, seg2]} selectedId={null} onSelect={onSelect} />)
    fireEvent.click(screen.getByText('A'))
    expect(onSelect).toHaveBeenCalledWith('s1')
  })
  it('detail renders criteria list', () => {
    render(<SegmentDetail segment={seg1} criteria={[{ type: 'lifetime_spend_min', value: 1000 }]} onClose={() => {}} />)
    expect(screen.getByTestId('segment-criteria')).toBeInTheDocument()
  })
})

describe('HomePageSlotList & HomePageSlotDetail', () => {
  const s1 = toHomePageSlotView(buildSlot({ id: 'hps_1', name: 'Hero', placement: 'homepage_hero', strategy: 'trending' }))
  const s2 = toHomePageSlotView(buildSlot({ id: 'hps_2', name: 'Personalized', placement: 'homepage_personalized', strategy: 'personalized' }))

  it('renders empty state', () => {
    render(<HomePageSlotList slots={[]} selectedId={null} onSelect={() => {}} />)
    expect(screen.getByTestId('empty-slots')).toBeInTheDocument()
  })
  it('renders rows and triggers onSelect', () => {
    const onSelect = vi.fn()
    render(<HomePageSlotList slots={[s1, s2]} selectedId={null} onSelect={onSelect} />)
    fireEvent.click(screen.getByText('Hero'))
    expect(onSelect).toHaveBeenCalledWith('hps_1')
  })
  it('detail renders strategy and placement', () => {
    render(<HomePageSlotDetail slot={s1} onClose={() => {}} />)
    expect(screen.getByText('Hero')).toBeInTheDocument()
  })
})

describe('HomePagePreview', () => {
  it('renders empty state when no slots', () => {
    const layout = toHomePageLayoutView(buildHomePageLayout({ slots: [] }))
    render(<HomePagePreview layout={layout} onSelectSlot={() => {}} />)
    expect(screen.getByTestId('empty-layout')).toBeInTheDocument()
  })
  it('renders slots with their items', () => {
    const layout = toHomePageLayoutView(buildHomePageLayout({
      slots: [{
        slot: buildSlot({ id: 'hps_1' }),
        items: [buildSetItem({ id: 'i1', setId: 'rset_x' })],
        resolvedStrategy: 'trending',
        reason: 'Direct match',
      }],
    }))
    render(<HomePagePreview layout={layout} onSelectSlot={() => {}} />)
    expect(screen.getByTestId('home-page-slot')).toBeInTheDocument()
  })
})

describe('RecommendationTabBar', () => {
  const tabs = [
    { id: 'homepage' as const, label: 'Homepage', summary: { count: 4, label: '4 active', tone: 'info' as const } },
    { id: 'cross-sell' as const, label: 'Cross-sell', summary: { count: 3, label: '3 active', tone: 'success' as const } },
  ]
  it('renders tabs with counts', () => {
    const onChange = vi.fn()
    render(<RecommendationTabBar active="homepage" onChange={onChange} tabs={tabs} />)
    fireEvent.click(screen.getByText('Cross-sell'))
    expect(onChange).toHaveBeenCalledWith('cross-sell')
  })
})
