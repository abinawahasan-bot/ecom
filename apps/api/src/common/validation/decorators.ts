import { z, ZodTypeAny } from 'zod'
import { ZodValidationPipe, type ZodValidationOptions } from '../pipes/zod-validation.pipe'

export function ZodBody(schema: ZodTypeAny, options?: ZodValidationOptions) {
  return new ZodValidationPipe(schema, options)
}

export function ZodQuery(schema: ZodTypeAny, options?: ZodValidationOptions) {
  return new ZodValidationPipe(schema, { ...options, transform: options?.transform ?? true })
}

export function ZodParam(schema: ZodTypeAny, options?: ZodValidationOptions) {
  return new ZodValidationPipe(schema, { ...options, transform: options?.transform ?? true })
}

export type ZodInfer<T> = T extends z.ZodType<infer U> ? U : never
