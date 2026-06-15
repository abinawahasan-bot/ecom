import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'

export async function GET() {
  const start = Date.now()
  const checks: Record<string, { ok: boolean; latencyMs: number; error?: string }> = {}
  const services = ['postgres', 'redis', 'meilisearch', 'minio', 'mailhog']
  for (const service of services) {
    const t0 = Date.now()
    try {
      if (service === 'postgres') {
        const { Client } = await import('pg')
        const client = new Client({ connectionString: process.env.DATABASE_URL, connectionTimeoutMillis: 1500 })
        await client.connect()
        await client.query('SELECT 1')
        await client.end()
        checks[service] = { ok: true, latencyMs: Date.now() - t0 }
      } else if (service === 'redis') {
        const { default: Redis } = await import('ioredis')
        const r = new Redis(process.env.REDIS_URL!, { lazyConnect: true, connectTimeout: 1500, maxRetriesPerRequest: 1 })
        await r.connect()
        await r.ping()
        await r.quit()
        checks[service] = { ok: true, latencyMs: Date.now() - t0 }
      } else if (service === 'meilisearch') {
        const res = await fetch(process.env.MEILISEARCH_HOST!, { signal: AbortSignal.timeout(1500) })
        checks[service] = { ok: res.ok, latencyMs: Date.now() - t0 }
      } else if (service === 'minio') {
        const res = await fetch(process.env.S3_ENDPOINT!, { signal: AbortSignal.timeout(1500) })
        checks[service] = { ok: res.ok, latencyMs: Date.now() - t0 }
      } else if (service === 'mailhog') {
        const res = await fetch(process.env.MAILHOG_URL ?? 'http://localhost:8025', { signal: AbortSignal.timeout(1500) })
        checks[service] = { ok: res.ok, latencyMs: Date.now() - t0 }
      }
    } catch (e) {
      checks[service] = { ok: false, latencyMs: Date.now() - t0, error: (e as Error).message }
    }
  }
  const allOk = Object.values(checks).every((c) => c.ok)
  return NextResponse.json(
    {
      status: allOk ? 'ok' : 'degraded',
      service: 'meridian-web',
      version: process.env.APP_VERSION ?? '0.1.0',
      uptime: process.uptime(),
      timestamp: new Date().toISOString(),
      latencyMs: Date.now() - start,
      checks,
    },
    { status: allOk ? 200 : 503 }
  )
}
