import type { Campaign, CampaignAuditEntry, CampaignStore } from './campaign-types'

export function createCampaignStore(): CampaignStore {
  return { campaigns: new Map(), sequence: 0, auditLog: [] }
}
export function getCampaignById(store: CampaignStore, id: string): Campaign | undefined {
  return store.campaigns.get(id)
}
export function listAllCampaigns(store: CampaignStore): Campaign[] {
  return Array.from(store.campaigns.values()).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}
export function listCampaignsByStatus(store: CampaignStore, status: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.status === status)
}
export function listCampaignsByChannel(store: CampaignStore, channel: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.channel === channel)
}
export function listActiveCampaigns(store: CampaignStore, atIso: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.status === 'active' && isCampaignInWindow(c, atIso))
}
export function listCampaignsBySegment(store: CampaignStore, segmentId: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.audienceSegmentId === segmentId)
}
export function listCampaignsByBanner(store: CampaignStore, bannerId: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.assignedBannerId === bannerId)
}
export function listCampaignsByBlogPost(store: CampaignStore, blogPostId: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.assignedBlogPostId === blogPostId)
}
export function listCampaignsByPage(store: CampaignStore, pageId: string): Campaign[] {
  return listAllCampaigns(store).filter((c) => c.assignedPageId === pageId)
}
export function isCampaignInWindow(c: Campaign, atIso: string): boolean {
  if (new Date(c.startAt).getTime() > new Date(atIso).getTime()) return false
  if (c.endAt !== undefined && new Date(c.endAt).getTime() < new Date(atIso).getTime()) return false
  return true
}
export function nextCampaignSequence(store: CampaignStore): number {
  store.sequence += 1
  return store.sequence
}
export function appendCampaignEvent(store: CampaignStore, type: string, payload: CampaignAuditEntry['payload']): void {
  store.auditLog.push({
    id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`,
    type,
    payload,
    occurredAt: new Date().toISOString(),
  })
}
