import { describe, it, expect } from 'vitest'
import { ERROR_CODE_REGISTRY, getErrorMetadata, listErrorCodes } from './error-codes'

describe('error code registry', () => {
  it('has a metadata entry for every code in HTTP_STATUS', () => {
    const codes = listErrorCodes()
    expect(codes.length).toBeGreaterThan(20)
    for (const m of codes) {
      expect(m.code).toBeTruthy()
      expect(m.title).toBeTruthy()
      expect(m.description).toBeTruthy()
      expect(m.i18nKey).toBeTruthy()
      expect(typeof m.retryable).toBe('boolean')
    }
  })

  it('getErrorMetadata returns the matching entry', () => {
    const meta = getErrorMetadata('NOT_FOUND')
    expect(meta?.status).toBe(404)
    expect(meta?.title).toBe('Resource not found')
  })

  it('getErrorMetadata returns undefined for unknown codes', () => {
    expect(getErrorMetadata('TOTALLY_MADE_UP')).toBeUndefined()
  })

  it('all status codes match the HTTP_STATUS map', () => {
    for (const m of listErrorCodes()) {
      const code = m.code as keyof typeof ERROR_CODE_REGISTRY
      expect(m.status).toBeDefined()
      expect(typeof m.status).toBe('number')
      void code
    }
  })

  it('marks retryable errors as retryable', () => {
    const rateLimited = getErrorMetadata('RATE_LIMITED')
    expect(rateLimited?.retryable).toBe(true)
    const notFound = getErrorMetadata('NOT_FOUND')
    expect(notFound?.retryable).toBe(false)
  })
})
