import { describe, expect, it } from 'vitest'
import { FULFILLMENT_CONFIG, getFulfillmentConfig, isCarrierEnabled, isRefundMethodAllowed, isReturnReasonAllowed } from './fulfillment-config'
import { FulfillmentError, NotFoundError, ValidationError, normalizeFulfillmentError } from './fulfillment-errors'

describe('fulfillment-config', () => {
  it('returns config with default values', () => {
    expect(FULFILLMENT_CONFIG.returnPolicyDays).toBe(30)
    expect(FULFILLMENT_CONFIG.invoicePaymentTermsDays).toBe(30)
  })

  it('getFulfillmentConfig returns the same config', () => {
    expect(getFulfillmentConfig()).toBe(FULFILLMENT_CONFIG)
  })

  it('isCarrierEnabled returns true for known carriers', () => {
    expect(isCarrierEnabled('ups')).toBe(true)
    expect(isCarrierEnabled('dhl')).toBe(true)
  })

  it('isCarrierEnabled returns false for unknown carriers', () => {
    expect(isCarrierEnabled('unknown_carrier')).toBe(false)
  })

  it('isReturnReasonAllowed checks against allowed list', () => {
    expect(isReturnReasonAllowed('defective')).toBe(true)
    expect(isReturnReasonAllowed('unknown_reason')).toBe(false)
  })

  it('isRefundMethodAllowed checks against allowed list', () => {
    expect(isRefundMethodAllowed('store_credit')).toBe(true)
    expect(isRefundMethodAllowed('crypto')).toBe(false)
  })
})

describe('fulfillment-errors', () => {
  it('FulfillmentError includes code, message, statusCode', () => {
    const e = new FulfillmentError('x', 'msg', 418)
    expect(e.code).toBe('x')
    expect(e.message).toBe('msg')
    expect(e.statusCode).toBe(418)
  })

  it('NotFoundError formats resource and id', () => {
    const e = new NotFoundError('order', 'ord_1')
    expect(e.code).toBe('not_found')
    expect(e.statusCode).toBe(404)
    expect(e.message).toContain('ord_1')
  })

  it('ValidationError accepts param', () => {
    const e = new ValidationError('bad', 'email')
    expect(e.code).toBe('validation_error')
    expect(e.param).toBe('email')
    expect(e.statusCode).toBe(400)
  })

  it('normalizeFulfillmentError unwraps FulfillmentError', () => {
    const e = new NotFoundError('x', 'y')
    const n = normalizeFulfillmentError(e)
    expect(n.code).toBe('not_found')
    expect(n.statusCode).toBe(404)
  })

  it('normalizeFulfillmentError handles generic Error', () => {
    const n = normalizeFulfillmentError(new Error('boom'))
    expect(n.code).toBe('internal_error')
    expect(n.statusCode).toBe(500)
  })

  it('normalizeFulfillmentError handles unknown', () => {
    const n = normalizeFulfillmentError('string')
    expect(n.code).toBe('internal_error')
    expect(n.statusCode).toBe(500)
  })

  it('toJSON includes param when present', () => {
    const e = new ValidationError('bad', 'email')
    const j = e.toJSON()
    expect(j.param).toBe('email')
  })

  it('toJSON omits param when absent', () => {
    const e = new NotFoundError('x', 'y')
    const j = e.toJSON()
    expect(j.param).toBeUndefined()
  })
})
