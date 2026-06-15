import type { Banner, BannerAuditEntry, BannerStore } from './banner-types'

export function createBannerStore(): BannerStore {
  return {
    banners: new Map(),
    sequence: 0,
    auditLog: [],
  }
}

export function getBannerById(store: BannerStore, id: string): Banner | undefined {
  return store.banners.get(id)
}

export function listAllBanners(store: BannerStore): Banner[] {
  return Array.from(store.banners.values()).sort((a, b) => a.priority - b.priority || b.createdAt.localeCompare(a.createdAt))
}

export function listActiveBanners(store: BannerStore, atIso: string): Banner[] {
  return listAllBanners(store).filter((b) => b.status === 'active' && isBannerInWindow(b, atIso))
}

export function listBannersByPlacement(store: BannerStore, placement: string, atIso: string): Banner[] {
  return listAllBanners(store).filter((b) => b.placement === placement && b.status === 'active' && isBannerInWindow(b, atIso))
}

export function listBannersByStatus(store: BannerStore, status: string): Banner[] {
  return listAllBanners(store).filter((b) => b.status === status)
}

export function isBannerInWindow(b: Banner, atIso: string): boolean {
  if (new Date(b.startsAt).getTime() > new Date(atIso).getTime()) return false
  if (b.endsAt !== undefined && new Date(b.endsAt).getTime() < new Date(atIso).getTime()) return false
  return true
}

export function nextBannerSequence(store: BannerStore): number {
  store.sequence += 1
  return store.sequence
}

export function appendBannerEvent(store: BannerStore, type: string, payload: BannerAuditEntry['payload']): void {
  store.auditLog.push({
    id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    occurredAt: new Date().toISOString(),
  })
}
