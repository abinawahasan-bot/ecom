import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { ProductDetail, Reviews, ProductQA, productSampleData, sampleReviews, sampleQAEntries } from '@/components/products'
import { productListingData } from './listing-data'

export async function generateStaticParams() {
  return productListingData.map(item => ({ slug: item.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const item = productListingData.find(p => p.slug === slug)
  if (!item) return { title: 'Product Not Found' }
  return {
    title: `${item.title} — MERIDIAN`,
    description: item.subtitle ?? `Shop ${item.title} at MERIDIAN.`,
  }
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }): Promise<React.ReactElement> {
  const { slug } = await params
  const item = productListingData.find(p => p.slug === slug)
  if (!item) notFound()

  return (
    <main className="mx-auto w-full max-w-screen-2xl px-0 py-8 sm:py-12 lg:py-16">
      <ProductDetail
        product={productSampleData}
        relatedProducts={productListingData.filter(p => p.slug !== slug).slice(0, 4).map(item => ({
          id: item.id,
          name: item.title,
          href: item.href,
          image: item.images[0] ?? { src: '', alt: '' },
          price: item.price,
        }))}
      />
      <div className="mx-auto mt-16 max-w-5xl px-4 sm:px-6 lg:px-0">
        <Reviews
          id="reviews"
          productId={slug}
          productName={item.title}
          reviews={sampleReviews}
          rating={{ value: item.rating?.value ?? 4.5, count: item.rating?.count ?? sampleReviews.length }}
        />
        <div className="mt-16 border-t border-stone-200 pt-12">
          <ProductQA
            id="questions"
            productId={slug}
            productName={item.title}
            entries={sampleQAEntries}
            showCategories
            categories={[
              { id: 'fit', label: 'Fit' },
              { id: 'care', label: 'Care' },
              { id: 'materials', label: 'Materials' },
              { id: 'shipping', label: 'Shipping' },
            ]}
          />
        </div>
      </div>
    </main>
  )
}
