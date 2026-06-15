import { createFulfillmentStore, type FulfillmentStore } from './fulfillment-store'

let _store: FulfillmentStore | null = null

export function getFulfillmentRouteStore(): FulfillmentStore {
  if (!_store) {
    _store = createFulfillmentStore()
  }
  return _store
}

export function setFulfillmentRouteStore(store: FulfillmentStore): void {
  _store = store
}

export function resetFulfillmentRouteStore(): void {
  _store = createFulfillmentStore()
}
