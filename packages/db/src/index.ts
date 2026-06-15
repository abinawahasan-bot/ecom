export { PrismaClient, Prisma } from '@prisma/client'
export type * from '@prisma/client'

export interface ConnectionResult {
  readonly ok: boolean
  readonly latencyMs?: number
  readonly error?: string
}

let isConnected = false

export async function connect(): Promise<void> {
  isConnected = true
}

export async function disconnect(): Promise<void> {
  isConnected = false
}

export async function checkConnection(): Promise<ConnectionResult> {
  const start = Date.now()
  try {
    if (!isConnected) {
      return { ok: false, error: 'Not connected' }
    }
    return { ok: true, latencyMs: Date.now() - start }
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : String(err),
    }
  }
}

export function isHealthy(): boolean {
  return isConnected
}
