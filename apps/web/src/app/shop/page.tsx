import {
  CategoryBrowser,
  CollectionBrowser,
  CollectionFeatured,
  CollectionTabs,
  FilterPanel,
  FilterChips,
  FilterMobile,
  SortMenu,
  PaginationControl,
  PageSizeSelector,
  buildPaginationInfo,
  getActiveChips,
  sampleCategories,
  sampleCollections,
  sampleFilterGroups,
  sampleSortOptions,
} from '@/components/browse'

export const metadata = {
  title: 'Shop — MERIDIAN',
  description: 'Browse our categories, collections, and curated edits.',
}

const featuredCollection = sampleCollections[0]!
const secondaryCollections = sampleCollections.slice(1, 3)
const sampleActiveValues = { category: ['knitwear', 'outerwear'], size: ['m', 'l'] }
const sampleCurrentSort = 'price-asc' as const
const samplePage = 1
const samplePageSize = 12
const sampleTotalItems = 156
const samplePaginationInfo = buildPaginationInfo(samplePage, samplePageSize, sampleTotalItems)

export default function ShopPage(): React.ReactElement {
  const activeChips = getActiveChips(sampleFilterGroups, sampleActiveValues)
  return (
    <main className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
      <header className="mb-12">
        <p className="text-2xs font-semibold uppercase tracking-widest text-ink-500">Shop</p>
        <h1 className="mt-2 font-serif text-4xl text-ink-900 sm:text-5xl">All categories &amp; collections</h1>
        <p className="mt-3 max-w-2xl text-base text-ink-700">
          Browse our seasonal collections, narrow by category, color, size, and price, then sort to find the pieces that fit your wardrobe.
        </p>
      </header>

      <section className="mb-16" aria-labelledby="collections-section">
        <h2 id="collections-section" className="mb-6 font-serif text-2xl text-ink-900">
          Collections
        </h2>
        <CollectionTabs
          collections={sampleCollections}
          defaultActiveId={featuredCollection.id}
          className="mb-6 border-b border-stone-200"
        />
        <CollectionFeatured collection={featuredCollection} secondary={secondaryCollections} />
      </section>

      <section className="mb-16" aria-labelledby="browse-section">
        <h2 id="browse-section" className="mb-6 font-serif text-2xl text-ink-900">
          Browse all
        </h2>
        <CollectionBrowser
          collections={sampleCollections}
          showTabs={false}
          showFeatured={false}
          layout="grid"
          columns={3}
          heading="Every collection"
        />
      </section>

      <section className="mb-16" aria-labelledby="categories-section">
        <h2 id="categories-section" className="mb-6 font-serif text-2xl text-ink-900">
          Categories
        </h2>
        <CategoryBrowser
          categories={sampleCategories}
          variant="grid"
          columns={3}
          showFeaturedFirst
          heading="Shop by category"
        />
      </section>

      <section className="mb-16" aria-labelledby="filter-section">
        <h2 id="filter-section" className="mb-6 font-serif text-2xl text-ink-900">
          Filter &amp; sort
        </h2>
        <div className="grid grid-cols-1 gap-8 lg:grid-cols-[280px_1fr]">
          <FilterPanel
            groups={sampleFilterGroups}
            defaultValues={sampleActiveValues}
          />
          <div className="flex flex-col gap-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <FilterChips
                chips={activeChips}
              />
              <div className="flex items-center gap-3">
                <FilterMobile
                  groups={sampleFilterGroups}
                  defaultValues={sampleActiveValues}
                  resultCount={sampleTotalItems}
                />
                <SortMenu
                  options={sampleSortOptions}
                  defaultValue={sampleCurrentSort}
                />
                <PageSizeSelector pageSize={samplePageSize} />
              </div>
            </div>

            <div className="rounded-sm border border-stone-200 bg-paper-50 p-8 text-center text-sm text-ink-500">
              156 products &middot; showing {samplePaginationInfo.startIndex}–{samplePaginationInfo.endIndex}
            </div>

            <PaginationControl
              page={samplePage}
              pageSize={samplePageSize}
              totalItems={sampleTotalItems}
              showJumpToPage
            />
          </div>
        </div>
      </section>
    </main>
  )
}
