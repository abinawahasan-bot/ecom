import { createCampaignStore } from './campaign-store'
import type { CampaignStore } from './campaign-types'

let _store: CampaignStore | null = null
export function getCampaignRouteStore(): CampaignStore {
  if (!_store) _store = createCampaignStore()
  return _store
}
export function setCampaignRouteStore(s: CampaignStore): void { _store = s }
export function resetCampaignRouteStore(): void { _store = null }
