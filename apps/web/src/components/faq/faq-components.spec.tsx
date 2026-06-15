import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { act, render, screen } from '@testing-library/react'
import { _resetForTests, useFaqStore } from './faq-store'
import { faqSampleSeed } from './faq-sample-data'
import { FaqList } from './FaqList'
import { FaqDetail } from './FaqDetail'
import { FaqAnalyticsPanel } from './FaqAnalyticsPanel'
import { FaqTabBar } from './FaqTabBar'
import { FaqPage } from './FaqPage'
import { ToneBadge } from './ToneBadge'
import { toFaqItemView, buildFaqAnalytics, toFaqCategoryView } from './faq-types'

beforeEach(() => { _resetForTests(); useFaqStore.getState().reset() })
afterEach(() => { useFaqStore.getState().reset() })

describe('faq components', () => {
  it('ToneBadge renders with tone', () => {
    render(<ToneBadge label="X" tone="success" testId="t" />)
    expect(screen.getByTestId('t').getAttribute('data-tone')).toBe('success')
  })

  it('FaqList empty + populated', () => {
    const { rerender } = render(<FaqList items={[]} selectedId={null} onSelect={() => undefined} />)
    expect(screen.getByTestId('empty-faqs')).toBeTruthy()
    const cat = faqSampleSeed.categories[0]!
    const items = faqSampleSeed.items.map((i) => toFaqItemView(i, cat))
    rerender(<FaqList items={items} selectedId={items[0]?.id ?? null} onSelect={() => undefined} />)
    expect(screen.getByTestId('faq-list')).toBeTruthy()
  })

  it('FaqDetail empty + populated', () => {
    const { rerender } = render(<FaqDetail item={null} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onVoteHelpful={() => undefined} />)
    expect(screen.getByTestId('empty-faq-detail')).toBeTruthy()
    const cat = faqSampleSeed.categories[0]!
    const v = toFaqItemView(faqSampleSeed.items[0]!, cat)
    rerender(<FaqDetail item={v} onPublish={() => undefined} onUnpublish={() => undefined} onArchive={() => undefined} onTrackView={() => undefined} onVoteHelpful={() => undefined} />)
    expect(screen.getByTestId('faq-detail-question')).toBeTruthy()
    expect(screen.getByTestId('faq-detail-answer')).toBeTruthy()
  })

  it('FaqAnalyticsPanel renders summary, top, by-category, by-locale', () => {
    const cat = faqSampleSeed.categories[0]!
    const items = faqSampleSeed.items.map((i) => toFaqItemView(i, cat))
    const categories = faqSampleSeed.categories.map((c) => toFaqCategoryView(c))
    const topViewed = items.slice().sort((a, b) => b.viewCount - a.viewCount).slice(0, 5)
    const topHelpful = items.filter((x) => x.helpfulCount + x.notHelpfulCount > 0).sort((a, b) => b.helpfulRate - a.helpfulRate).slice(0, 5)
    const a = buildFaqAnalytics(items, categories, topViewed, topHelpful, [], [])
    render(<FaqAnalyticsPanel analytics={a} />)
    expect(screen.getByTestId('faq-analytics-summary')).toBeTruthy()
    expect(screen.getByTestId('faq-top-viewed')).toBeTruthy()
    expect(screen.getByTestId('faq-top-helpful')).toBeTruthy()
    expect(screen.getByTestId('faq-by-category')).toBeTruthy()
    expect(screen.getByTestId('faq-by-locale')).toBeTruthy()
  })

  it('FaqTabBar marks active tab', () => {
    const tabs = [
      { key: 'list' as const, label: 'Questions', description: 'l', badge: 6 },
      { key: 'detail' as const, label: 'Detail', description: 'd', badge: 0 },
      { key: 'analytics' as const, label: 'Analytics', description: 'a', badge: 6 },
    ]
    render(<FaqTabBar active="detail" onChange={() => undefined} tabs={tabs} />)
    expect(screen.getByTestId('tab-detail').getAttribute('data-active')).toBe('true')
  })

  it('FaqPage renders and switches tabs', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    render(<FaqPage />)
    expect(screen.getByTestId('faq-page')).toBeTruthy()
    expect(screen.getByTestId('faq-list')).toBeTruthy()
    act(() => { useFaqStore.getState().setActiveTab('analytics') })
    expect(screen.getByTestId('faq-analytics-panel')).toBeTruthy()
  })

  it('FaqPage selectFaq shows detail in list view', () => {
    useFaqStore.getState().hydrate({ categories: faqSampleSeed.categories, items: faqSampleSeed.items })
    render(<FaqPage />)
    const first = useFaqStore.getState().view.items[0]
    expect(first).toBeDefined()
    if (!first) return
    act(() => { useFaqStore.getState().selectFaq(first.id) })
    expect(screen.getByTestId('faq-detail')).toBeTruthy()
  })
})
