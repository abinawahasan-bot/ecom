import { describe, it, expect, vi, beforeEach } from 'vitest'
import { Logger } from 'pino'
import { AppLoggerService } from './app-logger.service'

vi.mock('pino-pretty', () => ({}))

const baseConfig = {
  get: (key: string, def?: unknown) => {
    const map: Record<string, unknown> = {
      NODE_ENV: 'test',
      LOG_LEVEL: 'info',
      LOG_PRETTY: 'false',
      SERVICE_NAME: 'meridian-api-test',
      SERVICE_VERSION: '0.0.0-test',
    }
    return map[key] ?? def
  },
  getOrThrow: (key: string) => {
    const map: Record<string, unknown> = {
      NODE_ENV: 'test',
      LOG_LEVEL: 'info',
      LOG_PRETTY: 'false',
      SERVICE_NAME: 'meridian-api-test',
      SERVICE_VERSION: '0.0.0-test',
    }
    if (!(key in map)) throw new Error(`Missing config: ${key}`)
    return map[key]
  },
}

describe('AppLoggerService', () => {
  let service: AppLoggerService
  let mockLogger: { info: ReturnType<typeof vi.fn>; warn: ReturnType<typeof vi.fn>; error: ReturnType<typeof vi.fn>; debug: ReturnType<typeof vi.fn>; trace: ReturnType<typeof vi.fn>; fatal: ReturnType<typeof vi.fn>; child: ReturnType<typeof vi.fn> }

  beforeEach(() => {
    service = new AppLoggerService(baseConfig as never)
    mockLogger = {
      info: vi.fn(),
      warn: vi.fn(),
      error: vi.fn(),
      debug: vi.fn(),
      trace: vi.fn(),
      fatal: vi.fn(),
      child: vi.fn().mockReturnThis(),
    }
    ;(service as unknown as { root: Logger }).root = mockLogger as unknown as Logger
  })

  it('logs info messages via NestJS LoggerService interface', () => {
    service.log('hello world')
    expect(mockLogger.info).toHaveBeenCalled()
  })

  it('serializes Error objects with name, message, and stack', () => {
    const err = new Error('boom')
    service.error(err)
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        err: expect.objectContaining({ name: 'Error', message: 'boom', stack: expect.any(String) }),
        msg: 'boom',
      }),
    )
  })

  it('exposes error code on serialized errors when present', () => {
    const err = Object.assign(new Error('not found'), { code: 'NOT_FOUND', status: 404 })
    service.error(err)
    expect(mockLogger.error).toHaveBeenCalledWith(
      expect.objectContaining({
        err: expect.objectContaining({ name: 'Error', code: 'NOT_FOUND', status: 404 }),
      }),
    )
  })

  it('child() returns a child logger', () => {
    const child = service.child({ component: 'auth' })
    expect(mockLogger.child).toHaveBeenCalledWith({ component: 'auth' })
    expect(child).toBe(mockLogger)
  })

  it('respects log level routing', () => {
    service.warn('caution')
    expect(mockLogger.warn).toHaveBeenCalled()
    service.fatal('crash')
    expect(mockLogger.fatal).toHaveBeenCalled()
  })
})
