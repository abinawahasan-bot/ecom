import type { Metadata } from 'next'
import {
  AnnouncementBar,
  Hero,
  FeaturedCollection,
  BestSellers,
  NewArrivals,
  SeasonalCollection,
  Editorial,
  Newsletter,
  SiteFooter,
  type AnnouncementBarMessage,
  type ProductCardProps,
  type EditorialArticle,
} from '@/components/sections'

export const metadata: Metadata = {
  title: 'Meridian — Considered objects, enduring design',
  description:
    'A curated collection of pieces chosen for their craft, longevity, and quiet presence. Made to live with, not just for a season.',
}

const ANNOUNCEMENTS: AnnouncementBarMessage[] = [
  { id: 'ship', text: 'Free shipping on orders over $100', href: '/shipping' },
  { id: 'new', text: 'The winter collection is now live', href: '/shop/winter' },
  { id: 'care', text: 'Carbon labelled on every PDP', href: '/sustainability' },
]

const FEATURED_PRODUCTS: ProductCardProps[] = [
  {
    id: 'fp-1',
    title: 'Hand-thrown stoneware vase',
    href: '/p/stoneware-vase',
    images: [
      { src: '/products/vase-1.jpg', alt: 'Hand-thrown stoneware vase, front view' },
      { src: '/products/vase-2.jpg', alt: 'Hand-thrown stoneware vase, side view' },
    ],
    price: { amount: 120, currency: 'USD' },
    rating: { value: 4.8, count: 32 },
  },
  {
    id: 'fp-2',
    title: 'Belgian linen throw',
    href: '/p/linen-throw',
    images: [{ src: '/products/throw-1.jpg', alt: 'Belgian linen throw folded on a wood bench' }],
    price: { amount: 180, currency: 'USD' },
    compareAtPrice: { amount: 220, currency: 'USD' },
    rating: { value: 4.9, count: 58 },
  },
  {
    id: 'fp-3',
    title: 'Solid oak serving board',
    href: '/p/oak-board',
    images: [{ src: '/products/board-1.jpg', alt: 'Solid oak serving board with bread' }],
    price: { amount: 95, currency: 'USD' },
    rating: { value: 4.7, count: 21 },
  },
  {
    id: 'fp-4',
    title: 'Hand-blown glass carafe',
    href: '/p/glass-carafe',
    images: [{ src: '/products/carafe-1.jpg', alt: 'Hand-blown glass carafe' }],
    price: { amount: 78, currency: 'USD' },
    rating: { value: 4.6, count: 14 },
  },
]

const BEST_SELLERS_TABS = [
  {
    id: 'all',
    label: 'All',
    products: FEATURED_PRODUCTS,
  },
  {
    id: 'home',
    label: 'Home',
    products: FEATURED_PRODUCTS.slice(0, 2),
  },
  {
    id: 'kitchen',
    label: 'Kitchen',
    products: FEATURED_PRODUCTS.slice(2, 4),
  },
]

const NEW_ARRIVALS: ProductCardProps[] = [
  {
    id: 'na-1',
    title: 'Stoneware tumbler, set of 2',
    href: '/p/tumbler-set',
    images: [{ src: '/products/tumbler-1.jpg', alt: 'Pair of stoneware tumblers' }],
    price: { amount: 64, currency: 'USD' },
  },
  {
    id: 'na-2',
    title: 'Merino wool blanket',
    href: '/p/merino-blanket',
    images: [{ src: '/products/blanket-1.jpg', alt: 'Folded merino wool blanket in oat' }],
    price: { amount: 240, currency: 'USD' },
  },
  {
    id: 'na-3',
    title: 'Walnut picture frame, 8x10',
    href: '/p/walnut-frame',
    images: [{ src: '/products/frame-1.jpg', alt: 'Walnut picture frame on a wall' }],
    price: { amount: 88, currency: 'USD' },
  },
  {
    id: 'na-4',
    title: 'Hand-poured beeswax candle',
    href: '/p/beeswax-candle',
    images: [{ src: '/products/candle-1.jpg', alt: 'Hand-poured beeswax candle' }],
    price: { amount: 36, currency: 'USD' },
  },
]

const WINTER_PRODUCTS: ProductCardProps[] = [
  {
    id: 'w-1',
    title: 'Brushed wool crewneck',
    href: '/p/wool-crewneck',
    images: [{ src: '/products/crew-1.jpg', alt: 'Brushed wool crewneck sweater' }],
    price: { amount: 220, currency: 'USD' },
  },
  {
    id: 'w-2',
    title: 'Hand-loomed wool throw',
    href: '/p/wool-throw',
    images: [{ src: '/products/w-throw-1.jpg', alt: 'Hand-loomed wool throw on a chair' }],
    price: { amount: 280, currency: 'USD' },
  },
  {
    id: 'w-3',
    title: 'Enameled steel mug',
    href: '/p/enamel-mug',
    images: [{ src: '/products/mug-1.jpg', alt: 'Enameled steel mug with tea' }],
    price: { amount: 32, currency: 'USD' },
  },
  {
    id: 'w-4',
    title: 'Felted wool slippers',
    href: '/p/wool-slippers',
    images: [{ src: '/products/slippers-1.jpg', alt: 'Felted wool slippers' }],
    price: { amount: 96, currency: 'USD' },
  },
]

const EDITORIAL_ARTICLES: EditorialArticle[] = [
  {
    id: 'art-1',
    title: 'On the slow loom',
    excerpt: 'A morning with a third-generation weaver in the Cotswolds, and what her grandmother taught her about patience.',
    href: '/journal/slow-loom',
    image: { src: '/journal/loom.jpg', alt: 'Hands working at a wooden loom' },
    category: 'Makers',
    readingTime: 7,
    publishedAt: '2026-05-12T10:00:00Z',
    author: { name: 'Iris Hall' },
  },
  {
    id: 'art-2',
    title: 'Why we still repair',
    excerpt: 'Repair is the most sustainable act we know. It is also, more unexpectedly, the most modern.',
    href: '/journal/repair',
    image: { src: '/journal/repair.jpg', alt: 'Mending a sleeve by hand' },
    category: 'Notes',
    readingTime: 5,
    publishedAt: '2026-04-28T10:00:00Z',
    author: { name: 'Theo Wren' },
  },
  {
    id: 'art-3',
    title: 'A vocabulary of quiet',
    excerpt: 'Words for the kind of design that does not announce itself. Restrained, not minimal. Calm, not cold.',
    href: '/journal/quiet',
    image: { src: '/journal/quiet.jpg', alt: 'A still life of objects on stone' },
    category: 'Essay',
    readingTime: 9,
    publishedAt: '2026-04-10T10:00:00Z',
    author: { name: 'Sable Lin' },
  },
]

export default function HomePage() {
  return (
    <>
      <AnnouncementBar messages={ANNOUNCEMENTS} sticky="none" />
      <main id="main">
        <Hero
          eyebrow="Winter 2026"
          title="Considered objects."
          subtitle="Enduring design."
          body="A small collection of pieces chosen for their craft, longevity, and quiet presence. Made to live with, not just for a season."
          image={{
            src: '/hero/hero-vase.jpg',
            alt: 'A hand-thrown stoneware vase on a sunlit stone surface',
            priority: true,
          }}
          primaryAction={{ label: 'Shop the collection', href: '/shop' }}
          secondaryAction={{ label: 'Read the journal', href: '/journal' }}
          fullHeight
        />

        <FeaturedCollection
          id="featured"
          eyebrow="Quiet forms"
          title="The winter edit"
          description="Six pieces, chosen for the colder months. Heft, warmth, and the kind of objects you reach for without thinking."
          href="/shop/winter"
          hrefLabel="View the winter edit"
          products={FEATURED_PRODUCTS}
          columns={4}
        />

        <BestSellers
          id="best-sellers"
          eyebrow="Most loved"
          title="Best sellers"
          description="The pieces our customers return to. The pieces we restock first."
          tabs={BEST_SELLERS_TABS}
          columns={4}
          showRank
          href="/shop/best-sellers"
        />

        <NewArrivals
          id="new-arrivals"
          eyebrow="Just landed"
          title="New arrivals"
          description="Recently added to the collection. Limited runs and small batches — when they are gone, they are gone."
          href="/shop/new"
          products={NEW_ARRIVALS}
          columns={4}
        />

        <SeasonalCollection
          id="winter"
          season="Winter 2026"
          title="A quieter season."
          subtitle="Made for slow days."
          body="Heavier weaves, deeper tones, the kind of objects that earn their place by lasting more than one winter."
          image={{ src: '/seasonal/winter.jpg', alt: 'Hand-loomed textiles draped over a wood chair by a window' }}
          imageSide="right"
          products={WINTER_PRODUCTS}
          href="/shop/winter"
          ctaLabel="Shop winter"
          theme="winter"
          startsAt="2026-12-01T00:00:00Z"
          endsAt="2026-02-28T00:00:00Z"
        />

        <Editorial
          id="journal"
          eyebrow="Field notes"
          title="The journal"
          description="Conversations with makers, essays on materials, and the thinking behind the objects."
          articles={EDITORIAL_ARTICLES}
          layout="feature"
          href="/journal"
          hrefLabel="Read the journal"
        />

        <Newsletter
          id="newsletter"
          eyebrow="Stay close"
          title="Quiet emails, on occasion."
          description="New collections, restocks, and the occasional field note. We send less than you think."
          perks={['New collection alerts', 'Restock notifications', 'Editorial features']}
          theme="light"
          layout="card"
        />

        <SiteFooter id="brand" logo="MERIDIAN" theme="paper" />
      </main>
    </>
  )
}
