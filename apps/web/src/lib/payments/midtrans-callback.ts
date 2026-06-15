import { createHash } from 'node:crypto'
import { getProviderConfig } from './payment-config'
import { SignatureVerificationError } from './payment-errors'
import { constantTimeEqual } from './payment-helpers'
import type { MidtransNotificationPayload } from './midtrans-types'

export function verifyMidtransSignature(
  payload: Pick<MidtransNotificationPayload, 'order_id' | 'status_code' | 'gross_amount' | 'signature_key'>,
  serverKey: string,
): boolean {
  const expected = createHash('sha512')
    .update(`${payload.order_id}${payload.status_code}${payload.gross_amount}${serverKey}`)
    .digest('hex')
  return constantTimeEqual(expected, payload.signature_key)
}

export function buildMidtransSignature(
  orderId: string,
  statusCode: string,
  grossAmount: string,
  serverKey: string,
): string {
  return createHash('sha512')
    .update(`${orderId}${statusCode}${grossAmount}${serverKey}`)
    .digest('hex')
}

export function constructMidtransNotification(
  payload: unknown,
  options: { serverKey: string; clockSkewSeconds?: number; currentTimestamp?: number },
): MidtransNotificationPayload {
  if (!payload || typeof payload !== 'object') {
    throw new SignatureVerificationError('Invalid Midtrans notification payload', 'midtrans', 'invalid_payload')
  }
  const obj = payload as Record<string, unknown>
  const required = ['order_id', 'status_code', 'gross_amount', 'signature_key', 'transaction_status']
  for (const key of required) {
    if (!(key in obj)) {
      throw new SignatureVerificationError(`Missing required field: ${key}`, 'midtrans', 'missing_field')
    }
  }
  const typed = obj as unknown as MidtransNotificationPayload
  if (!verifyMidtransSignature(typed, options.serverKey)) {
    throw new SignatureVerificationError('Midtrans signature verification failed', 'midtrans', 'signature_mismatch')
  }
  return typed
}

export function simulateMidtransNotification(
  base: Omit<MidtransNotificationPayload, 'signature_key'>,
  serverKey: string,
): MidtransNotificationPayload {
  const signature = buildMidtransSignature(base.order_id, base.status_code, base.gross_amount, serverKey)
  return { ...base, signature_key: signature }
}

export const MIDTRANS_SIGNATURE_CONFIG = getProviderConfig('midtrans')
