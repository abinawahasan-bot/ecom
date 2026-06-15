import type { AnalyticsStore } from './analytics-types'

export function createAnalyticsStore(): AnalyticsStore { return { kpis: new Map(), timeseries: new Map(), channels: new Map(), devices: new Map(), funnels: new Map(), sequence: 0, auditLog: [] } }
export function getKpiById(store: AnalyticsStore, id: string) { return store.kpis.get(id) }
export function getTimeseriesById(store: AnalyticsStore, id: string) { return store.timeseries.get(id) }
export function getChannelById(store: AnalyticsStore, id: string) { return store.channels.get(id) }
export function getDeviceById(store: AnalyticsStore, id: string) { return store.devices.get(id) }
export function getFunnelById(store: AnalyticsStore, id: string) { return store.funnels.get(id) }
export function listKpis(store: AnalyticsStore) { return Array.from(store.kpis.values()) }
export function listTimeseries(store: AnalyticsStore) { return Array.from(store.timeseries.values()).sort((a, b) => a.recordedAt.localeCompare(b.recordedAt)) }
export function listTimeseriesByMetric(store: AnalyticsStore, metric: string) { return listTimeseries(store).filter((t) => t.metric === metric) }
export function listChannels(store: AnalyticsStore) { return Array.from(store.channels.values()).sort((a, b) => b.revenue - a.revenue) }
export function listDevices(store: AnalyticsStore) { return Array.from(store.devices.values()).sort((a, b) => b.sessions - a.sessions) }
export function listFunnels(store: AnalyticsStore) { return Array.from(store.funnels.values()).sort((a, b) => a.stepNumber - b.stepNumber) }
export function nextSequence(store: AnalyticsStore) { store.sequence += 1; return store.sequence }
export function appendAudit(store: AnalyticsStore, type: string, payload: Record<string, string | number | boolean | undefined>): void { store.auditLog.push({ id: `evt_${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`, type, payload, occurredAt: new Date().toISOString() }) }
