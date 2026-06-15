export type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal'

export type LogEntry = {
  id: string
  level: LogLevel
  message: string
  context?: Record<string, unknown>
  timestamp: string
  source: 'client' | 'server'
  url?: string
  userAgent?: string
  userId?: string
}

export type ErrorReport = {
  id: string
  message: string
  stack?: string
  source: string
  level: LogLevel
  context: Record<string, unknown>
  occurredAt: string
}

export type MetricPoint = {
  name: string
  value: number
  unit: string
  tags: Record<string, string>
  timestamp: string
}

const LOG_KEY = 'meridian.monitoring.logs.v1'
const ERROR_KEY = 'meridian.monitoring.errors.v1'
const METRIC_KEY = 'meridian.monitoring.metrics.v1'
const MAX_ENTRIES = 500

function makeId(): string {
  return `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function trim<T>(arr: T[]): T[] {
  if (arr.length > MAX_ENTRIES) {
    return arr.slice(-MAX_ENTRIES)
  }
  return arr
}

function readLogs(): LogEntry[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(LOG_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeLogs(logs: LogEntry[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(LOG_KEY, JSON.stringify(trim(logs)))
}

function readErrors(): ErrorReport[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(ERROR_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeErrors(errors: ErrorReport[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(ERROR_KEY, JSON.stringify(trim(errors)))
}

function readMetrics(): MetricPoint[] {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(METRIC_KEY)
    return raw ? JSON.parse(raw) : []
  } catch {
    return []
  }
}

function writeMetrics(metrics: MetricPoint[]): void {
  if (typeof window === 'undefined') return
  localStorage.setItem(METRIC_KEY, JSON.stringify(trim(metrics)))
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

export const monitoringAdapter = {
  log(level: LogLevel, message: string, context?: Record<string, unknown>): void {
    const entry: LogEntry = {
      id: makeId(),
      level,
      message,
      context,
      timestamp: new Date().toISOString(),
      source: typeof window === 'undefined' ? 'server' : 'client',
      url: typeof window !== 'undefined' ? window.location.href : undefined,
      userAgent: typeof window !== 'undefined' ? window.navigator.userAgent : undefined,
    }
    const logs = readLogs()
    logs.push(entry)
    writeLogs(logs)
    if (level === 'error' || level === 'fatal') {
      const errors = readErrors()
      errors.push({
        id: entry.id,
        message: entry.message,
        source: entry.source,
        level,
        context: context ?? {},
        occurredAt: entry.timestamp,
      })
      writeErrors(errors)
    }
    void sendToServer('/api/monitoring/logs', entry)
  },

  debug(message: string, context?: Record<string, unknown>): void {
    this.log('debug', message, context)
  },

  info(message: string, context?: Record<string, unknown>): void {
    this.log('info', message, context)
  },

  warn(message: string, context?: Record<string, unknown>): void {
    this.log('warn', message, context)
  },

  error(message: string, context?: Record<string, unknown>): void {
    this.log('error', message, context)
  },

  fatal(message: string, context?: Record<string, unknown>): void {
    this.log('fatal', message, context)
  },

  captureException(error: Error, context: Record<string, unknown> = {}): void {
    const report: ErrorReport = {
      id: makeId(),
      message: error.message,
      stack: error.stack,
      source: 'client',
      level: 'error',
      context,
      occurredAt: new Date().toISOString(),
    }
    const errors = readErrors()
    errors.push(report)
    writeErrors(errors)
    void sendToServer('/api/monitoring/errors', report)
  },

  recordMetric(name: string, value: number, unit: string = 'count', tags: Record<string, string> = {}): void {
    const point: MetricPoint = {
      name,
      value,
      unit,
      tags,
      timestamp: new Date().toISOString(),
    }
    const metrics = readMetrics()
    metrics.push(point)
    writeMetrics(metrics)
    void sendToServer('/api/monitoring/metrics', point)
  },

  async getLogs(): Promise<LogEntry[]> {
    return readLogs()
  },

  async getErrors(): Promise<ErrorReport[]> {
    return readErrors()
  },

  async getMetrics(): Promise<MetricPoint[]> {
    return readMetrics()
  },

  sentryDsn(): string {
    return process.env.NEXT_PUBLIC_SENTRY_DSN ?? ''
  },
}
