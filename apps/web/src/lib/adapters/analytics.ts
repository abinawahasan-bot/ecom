export type AnalyticsEvent = {
  name: string
  properties: Record<string, string | number | boolean | null>
  timestamp: string
  sessionId: string
  userId?: string
  url: string
  referrer?: string
}

export type PageView = {
  url: string
  title: string
  timestamp: string
  sessionId: string
  userId?: string
  referrer?: string
  durationMs?: number
}

const EVENT_KEY = 'meridian.analytics.events.v1'
const PAGEVIEW_KEY = 'meridian.analytics.pageviews.v1'
const SESSION_KEY = 'meridian.analytics.session.v1'
const MAX_ENTRIES = 1000

function makeId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function getOrCreateSession(): string {
  if (typeof window === 'undefined') return 'server'
  let sessionId = sessionStorage.getItem(SESSION_KEY)
  if (!sessionId) {
    sessionId = `sess_${makeId()}`
    sessionStorage.setItem(SESSION_KEY, sessionId)
  }
  return sessionId
}

function readEvents(): AnalyticsEvent[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(EVENT_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeEvents(events: AnalyticsEvent[]): void {
  if (typeof window === 'undefined') return
  const trimmed = events.length > MAX_ENTRIES ? events.slice(-MAX_ENTRIES) : events
  localStorage.setItem(EVENT_KEY, JSON.stringify(trimmed))
}

function readPageViews(): PageView[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(PAGEVIEW_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writePageViews(views: PageView[]): void {
  if (typeof window === 'undefined') return
  const trimmed = views.length > MAX_ENTRIES ? views.slice(-MAX_ENTRIES) : views
  localStorage.setItem(PAGEVIEW_KEY, JSON.stringify(trimmed))
}

async function sendToServer(endpoint: string, payload: unknown): Promise<void> {
  try {
    await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      keepalive: true,
    })
  } catch {
  }
}

export const analyticsAdapter = {
  ga4Id(): string {
    return process.env.NEXT_PUBLIC_GA4_ID ?? 'G-MERIDIAN-DEMO'
  },

  plausibleDomain(): string {
    return process.env.NEXT_PUBLIC_PLAUSIBLE_DOMAIN ?? 'meridian.test'
  },

  pageView(url?: string, title?: string): void {
    if (typeof window === 'undefined') return
    const view: PageView = {
      url: url ?? window.location.pathname,
      title: title ?? document.title,
      timestamp: new Date().toISOString(),
      sessionId: getOrCreateSession(),
      referrer: document.referrer || undefined,
    }
    const views = readPageViews()
    views.push(view)
    writePageViews(views)
    void sendToServer('/api/analytics/pageview', view)
  },

  track(name: string, properties: Record<string, string | number | boolean | null> = {}): void {
    if (typeof window === 'undefined') return
    const event: AnalyticsEvent = {
      name,
      properties,
      timestamp: new Date().toISOString(),
      sessionId: getOrCreateSession(),
      url: window.location.pathname,
      referrer: document.referrer || undefined,
    }
    const events = readEvents()
    events.push(event)
    writeEvents(events)
    void sendToServer('/api/analytics/event', event)
  },

  identify(userId: string, traits: Record<string, string | number | boolean | null> = {}): void {
    if (typeof window === 'undefined') return
    sessionStorage.setItem('meridian.analytics.userId', userId)
    this.track('identify', { userId, ...traits })
  },

  async getEvents(): Promise<AnalyticsEvent[]> {
    return readEvents()
  },

  async getPageViews(): Promise<PageView[]> {
    return readPageViews()
  },

  ecommerce: {
    viewProduct(productId: string, name: string, price: number, currency: string): void {
      analyticsAdapter.track('view_item', { productId, name, price, currency })
    },
    addToCart(productId: string, name: string, price: number, quantity: number): void {
      analyticsAdapter.track('add_to_cart', { productId, name, price, quantity })
    },
    removeFromCart(productId: string): void {
      analyticsAdapter.track('remove_from_cart', { productId })
    },
    beginCheckout(cartId: string, value: number, currency: string, itemCount: number): void {
      analyticsAdapter.track('begin_checkout', { cartId, value, currency, itemCount })
    },
    purchase(orderId: string, value: number, currency: string, itemCount: number): void {
      analyticsAdapter.track('purchase', { orderId, value, currency, itemCount })
    },
  },
}
