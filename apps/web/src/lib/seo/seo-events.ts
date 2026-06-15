export type SeoEvent = {
  id: string
  type: 'redirect_created' | 'redirect_updated' | 'redirect_deleted' | 'redirect_activated' | 'redirect_deactivated' | 'audit_completed'
  payload: Record<string, string | number | boolean | undefined>
  timestamp: string
}

const events: SeoEvent[] = []

export function logSeoEvent(type: SeoEvent['type'], payload: Record<string, string | number | boolean | undefined>): void {
  events.push({ id: `seoevt_${events.length + 1}`, type, payload, timestamp: new Date().toISOString() })
}

export function listSeoEvents(): SeoEvent[] {
  return [...events]
}

export function clearSeoEvents(): void {
  events.length = 0
}
