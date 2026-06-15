import type { Order, OrderStore } from '@/lib/orders'
import { appendAudit, createOrdersStore, getOrderStats } from '@/lib/orders'
import { buildOrder, buildOrderSeed, buildOrderStore } from './orders-test-fixtures'

export function buildOrderStoreSample(): OrderStore {
  const store = createOrdersStore()
  const seed = buildOrderSeed()
  for (const o of seed) {
    store.orders.set(o.id, o)
    store.sequence = Math.max(store.sequence, parseInt(o.orderNumber.split('-')[1] ?? '0', 10))
  }
  appendAudit(store, 'orders.hydrate', { count: seed.length })
  return store
}

export function buildOrderStoreWith(n: number): OrderStore {
  const store = buildOrderStore()
  for (let i = 0; i < n; i++) {
    const o = buildOrder({ id: `o${i + 1}`, orderNumber: `ORD-${String(i + 1).padStart(6, '0')}`, total: 50 + i * 10 })
    store.orders.set(o.id, o)
  }
  return store
}

export function buildOrderStatsSample() {
  return getOrderStats(buildOrderStoreSample())
}

export const ordersSampleSeed: Order[] = buildOrderSeed()
export const orderSample = buildOrder()
export { buildOrder }
