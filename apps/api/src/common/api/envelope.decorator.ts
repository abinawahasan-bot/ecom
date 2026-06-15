import 'reflect-metadata'
import type { ApiPagination, ApiDeprecation } from './envelope'

export const API_ENVELOPE_META = 'api:envelope:meta'

export interface ApiEnvelopeMeta {
  pagination?: ApiPagination
  skip?: boolean
  deprecation?: ApiDeprecation
}

export function getApiEnvelopeMeta(
  handler: Function,
  classTarget: Function,
): ApiEnvelopeMeta | undefined {
  const fromHandler = Reflect.getMetadata(API_ENVELOPE_META, handler) as ApiEnvelopeMeta | undefined
  const fromClass = Reflect.getMetadata(API_ENVELOPE_META, classTarget) as ApiEnvelopeMeta | undefined
  return { ...(fromClass ?? {}), ...(fromHandler ?? {}) }
}

export function setApiEnvelopeMeta(target: Function, meta: ApiEnvelopeMeta): void {
  Reflect.defineMetadata(API_ENVELOPE_META, meta, target)
}

export const ApiPaginated = (pagination: ApiPagination): MethodDecorator & ClassDecorator => {
  return ((target: object | Function, propertyKey?: string | symbol, descriptor?: PropertyDescriptor) => {
    if (descriptor && propertyKey !== undefined) {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, descriptor.value) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(descriptor.value, { ...existing, pagination })
      return descriptor
    }
    if (typeof target === 'function') {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, target) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(target, { ...existing, pagination })
      return target as unknown as PropertyDescriptor
    }
    return undefined
  }) as unknown as MethodDecorator & ClassDecorator
}

export const ApiSkipEnvelope = (): MethodDecorator & ClassDecorator => {
  return ((target: object | Function, propertyKey?: string | symbol, descriptor?: PropertyDescriptor) => {
    if (descriptor && propertyKey !== undefined) {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, descriptor.value) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(descriptor.value, { ...existing, skip: true })
      return descriptor
    }
    if (typeof target === 'function') {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, target) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(target, { ...existing, skip: true })
      return target as unknown as PropertyDescriptor
    }
    return undefined
  }) as unknown as MethodDecorator & ClassDecorator
}

export const ApiDeprecated = (deprecation: ApiDeprecation): MethodDecorator & ClassDecorator => {
  return ((target: object | Function, propertyKey?: string | symbol, descriptor?: PropertyDescriptor) => {
    if (descriptor && propertyKey !== undefined) {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, descriptor.value) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(descriptor.value, { ...existing, deprecation })
      return descriptor
    }
    if (typeof target === 'function') {
      const existing = (Reflect.getMetadata(API_ENVELOPE_META, target) as ApiEnvelopeMeta | undefined) ?? {}
      setApiEnvelopeMeta(target, { ...existing, deprecation })
      return target as unknown as PropertyDescriptor
    }
    return undefined
  }) as unknown as MethodDecorator & ClassDecorator
}
