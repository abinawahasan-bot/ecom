import { z } from 'zod'

export interface OpenApiSchema {
  $ref?: string
  type?:
    | 'string'
    | 'number'
    | 'integer'
    | 'boolean'
    | 'array'
    | 'object'
    | 'null'
    | ReadonlyArray<'string' | 'number' | 'integer' | 'boolean' | 'array' | 'object' | 'null'>
  format?: string
  nullable?: boolean
  description?: string
  default?: unknown
  enum?: ReadonlyArray<string | number | null>
  const?: unknown
  minimum?: number
  maximum?: number
  exclusiveMinimum?: number
  exclusiveMaximum?: number
  minLength?: number
  maxLength?: number
  pattern?: string
  items?: OpenApiSchema
  properties?: Record<string, OpenApiSchema>
  required?: ReadonlyArray<string>
  additionalProperties?: OpenApiSchema | boolean
  anyOf?: ReadonlyArray<OpenApiSchema>
  oneOf?: ReadonlyArray<OpenApiSchema>
  allOf?: ReadonlyArray<OpenApiSchema>
  not?: OpenApiSchema
  discriminator?: { propertyName: string; mapping?: Record<string, string> }
  readOnly?: boolean
  writeOnly?: boolean
  deprecated?: boolean
  example?: unknown
  examples?: Record<string, { value: unknown; summary?: string; description?: string }>
  title?: string
  minItems?: number
  maxItems?: number
  uniqueItems?: boolean
}

export interface ZodToOpenApiOptions {
  definitions?: Map<string, OpenApiSchema>
  visited?: WeakSet<object>
  exampleOverrides?: WeakMap<object, unknown>
}

export function zodToOpenApi(schema: z.ZodType<unknown>, options: ZodToOpenApiOptions = {}): OpenApiSchema {
  const definitions = options.definitions ?? new Map<string, OpenApiSchema>()
  const visited = options.visited ?? new WeakSet<object>()
  return convert(schema, definitions, visited, options.exampleOverrides)
}

function convert(
  schema: z.ZodType<unknown>,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  exampleOverrides?: WeakMap<object, unknown>,
): OpenApiSchema {
  const def = schema._def as z.ZodTypeDef & {
    typeName?: string
    description?: string
    [key: string]: unknown
  }
  if (visited.has(schema)) {
    return { $ref: '#/components/schemas/Recursive' }
  }
  visited.add(schema)

  const description = typeof def.description === 'string' ? def.description : undefined
  const base: OpenApiSchema = description ? { description } : {}

  switch (def.typeName) {
    case 'ZodString':
      return applyString(def as z.ZodStringDef, base)
    case 'ZodNumber':
      return applyNumber(def as z.ZodNumberDef, base)
    case 'ZodBoolean':
      return { ...base, type: 'boolean' }
    case 'ZodDate':
      return { ...base, type: 'string', format: 'date-time' }
    case 'ZodNull':
      return { ...base, type: 'null' }
    case 'ZodUndefined':
    case 'ZodNever':
      return base
    case 'ZodBigInt':
      return { ...base, type: 'integer', format: 'int64' }
    case 'ZodSymbol':
      return { ...base, type: 'string' }
    case 'ZodLiteral':
      return applyLiteral(def as z.ZodLiteralDef<unknown>, base)
    case 'ZodEnum':
      return applyEnum(def as z.ZodEnumDef<[string, ...string[]]>, base)
    case 'ZodNativeEnum':
      return applyNativeEnum(def as z.ZodNativeEnumDef<unknown>, base)
    case 'ZodConst':
      return { ...base, const: (def as z.ZodConstDef<unknown>).value }
    case 'ZodArray':
      return applyArray(def as z.ZodArrayDef<z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodObject':
      return applyObject(schema as z.ZodObject<z.ZodRawShape>, base, definitions, visited, exampleOverrides)
    case 'ZodOptional':
      return applyOptional(def as z.ZodOptionalDef<z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodNullable':
      return applyNullable(def as z.ZodNullableDef<z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodDefault':
      return applyDefault(def as z.ZodDefaultDef<z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodEffects':
      return convert((def as z.ZodEffectsDef<z.ZodType<unknown>>).schema, definitions, visited, exampleOverrides)
    case 'ZodLazy': {
      const getter = (def as { getter?: () => z.ZodType<unknown> }).getter
      if (typeof getter === 'function') {
        return convert(getter(), definitions, visited, exampleOverrides)
      }
      const inner = (def as unknown as { schema?: z.ZodType<unknown> }).schema
      if (inner) return convert(inner, definitions, visited, exampleOverrides)
      return base
    }
    case 'ZodUnion':
    case 'ZodDiscriminatedUnion':
      return applyUnion(def.typeName, def as z.ZodUnionDef<ReadonlyArray<z.ZodType<unknown>>>, base, definitions, visited, exampleOverrides)
    case 'ZodIntersection':
      return applyIntersection(def as z.ZodIntersectionDef<z.ZodType<unknown>, z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodRecord':
      return applyRecord(def as z.ZodRecordDef<z.ZodType<unknown>, z.ZodType<unknown>>, base, definitions, visited, exampleOverrides)
    case 'ZodMap':
      return {
        ...base,
        type: 'object',
        additionalProperties: convert((def as z.ZodMapDef<z.ZodType<unknown>, z.ZodType<unknown>>).valueType, definitions, visited, exampleOverrides),
      }
    case 'ZodTuple':
      return applyTuple(def as z.ZodTupleDef<ReadonlyArray<z.ZodType<unknown>>, unknown>, base, definitions, visited, exampleOverrides)
    case 'ZodPromise':
      return convert((def as z.ZodPromiseDef<z.ZodType<unknown>>).schema, definitions, visited, exampleOverrides)
    case 'ZodFunction':
      return base
    case 'ZodAny':
      return { ...base, description: description ?? 'Any value' }
    case 'ZodUnknown':
      return base
    case 'ZodVoid':
      return { ...base, type: 'null' }
    case 'ZodBranded':
      return convert((def as z.ZodBrandedDef<z.ZodType<unknown>>).type, definitions, visited, exampleOverrides)
    case 'ZodCatch':
      return convert((def as z.ZodCatchDef<z.ZodType<unknown>>).schema, definitions, visited, exampleOverrides)
    case 'ZodPipeline':
      return convert((def as z.ZodPipelineDef<z.ZodType<unknown>, z.ZodType<unknown>>).out, definitions, visited, exampleOverrides)
    case 'ZodReadonly':
      return convert((def as z.ZodReadonlyDef<z.ZodType<unknown>>).innerType, definitions, visited, exampleOverrides)
    default:
      return base
  }

  void exampleOverrides
}

function applyString(def: z.ZodStringDef, base: OpenApiSchema): OpenApiSchema {
  const out: OpenApiSchema = { ...base, type: 'string' }
  const checks = (def.checks ?? []) as Array<{ kind: string; value?: number; regex?: RegExp }>
  for (const check of checks) {
    switch (check.kind) {
      case 'uuid':
        out.format = 'uuid'
        break
      case 'email':
        out.format = 'email'
        break
      case 'url':
        out.format = 'uri'
        break
      case 'emoji':
        break
      case 'cuid':
      case 'cuid2':
        out.format = 'string'
        break
      case 'regex':
        if (check.regex) out.pattern = check.regex.source
        break
      case 'min':
        if (typeof check.value === 'number') out.minLength = check.value
        break
      case 'max':
        if (typeof check.value === 'number') out.maxLength = check.value
        break
      case 'length':
        if (typeof check.value === 'number') {
          out.minLength = check.value
          out.maxLength = check.value
        }
        break
      case 'datetime':
        out.format = 'date-time'
        break
      case 'date':
        out.format = 'date'
        break
      case 'time':
        out.format = 'time'
        break
      case 'ip':
        out.format = check.value?.toString().includes('v6') ? 'ipv6' : 'ipv4'
        break
      case 'base64':
        out.format = 'byte'
        break
      case 'nanoid':
        out.format = 'string'
        break
      case 'ulid':
        out.format = 'string'
        break
      case 'trim':
      case 'toLowerCase':
      case 'toUpperCase':
      case 'includes':
      case 'startsWith':
      case 'endsWith':
      case 'lowercase':
      case 'uppercase':
        break
      default:
        break
    }
  }
  return out
}

function applyNumber(def: z.ZodNumberDef, base: OpenApiSchema): OpenApiSchema {
  const out: OpenApiSchema = { ...base, type: 'number' }
  const checks = (def.checks ?? []) as Array<{ kind: string; value?: number; inclusive?: boolean }>
  for (const check of checks) {
    switch (check.kind) {
      case 'int':
        out.type = 'integer'
        break
      case 'min':
        if (typeof check.value === 'number') {
          if (check.inclusive === false) out.exclusiveMinimum = check.value
          else out.minimum = check.value
        }
        break
      case 'max':
        if (typeof check.value === 'number') {
          if (check.inclusive === false) out.exclusiveMaximum = check.value
          else out.maximum = check.value
        }
        break
      case 'finite':
        break
      case 'multipleOf':
        if (typeof check.value === 'number') {
          out.multipleOf = check.value as never
        }
        break
      default:
        break
    }
  }
  return out
}

function applyLiteral(def: z.ZodLiteralDef<unknown>, base: OpenApiSchema): OpenApiSchema {
  const value = def.value
  if (value === null) return { ...base, const: null }
  if (typeof value === 'number' || typeof value === 'boolean' || typeof value === 'string') {
    return { ...base, const: value, enum: [value] }
  }
  return { ...base, const: value as never }
}

function applyEnum(def: z.ZodEnumDef<[string, ...string[]]>, base: OpenApiSchema): OpenApiSchema {
  return { ...base, type: 'string', enum: def.values as ReadonlyArray<string> }
}

function applyNativeEnum(def: z.ZodNativeEnumDef<unknown>, base: OpenApiSchema): OpenApiSchema {
  const values = Object.values(def.values as Record<string, string | number>)
  const isString = values.every(v => typeof v === 'string')
  return {
    ...base,
    type: isString ? 'string' : 'number',
    enum: values as ReadonlyArray<string | number>,
  }
}

function applyArray(
  def: z.ZodArrayDef<z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  const out: OpenApiSchema = {
    ...base,
    type: 'array',
    items: convert(def.type, definitions, visited, examples),
  }
  const minLength = (def as unknown as { minLength?: { value: number } | null }).minLength
  const maxLength = (def as unknown as { maxLength?: { value: number } | null }).maxLength
  if (minLength && typeof minLength.value === 'number') out.minItems = minLength.value
  if (maxLength && typeof maxLength.value === 'number') out.maxItems = maxLength.value
  if (out.minItems === undefined && out.maxItems === undefined) {
    const checks = (def as unknown as { checks?: Array<{ kind: string; value?: number }> }).checks ?? []
    for (const check of checks) {
      switch (check.kind) {
        case 'min':
          if (typeof check.value === 'number') out.minItems = check.value
          break
        case 'max':
          if (typeof check.value === 'number') out.maxItems = check.value
          break
        case 'length':
          if (typeof check.value === 'number') {
            out.minItems = check.value
            out.maxItems = check.value
          }
          break
        default:
          break
      }
    }
  }
  return out
}

function applyObject(
  schema: z.ZodObject<z.ZodRawShape>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  const shape = schema.shape
  const properties: Record<string, OpenApiSchema> = {}
  const required: string[] = []
  const shapeEntries = Object.entries(shape) as Array<[string, z.ZodType<unknown>]>
  for (const [key, value] of shapeEntries) {
    properties[key] = convert(value, definitions, visited, examples)
    if (!isOptionalInObject(value)) {
      required.push(key)
    }
  }
  const out: OpenApiSchema = {
    ...base,
    type: 'object',
    properties,
    required: required.length > 0 ? required : undefined,
    additionalProperties: false,
  }
  return out
}

function isOptionalInObject(schema: z.ZodType<unknown>): boolean {
  const def = schema._def as z.ZodTypeDef & { typeName?: string; innerType?: z.ZodType<unknown> }
  if (def.typeName === 'ZodOptional' || def.typeName === 'ZodNullable') return true
  if (def.typeName === 'ZodDefault') return true
  return false
}

function applyOptional(
  def: z.ZodOptionalDef<z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  return { ...convert(def.innerType, definitions, visited, examples), ...base, description: base.description ?? def.description }
}

function applyNullable(
  def: z.ZodNullableDef<z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  return { ...convert(def.innerType, definitions, visited, examples), nullable: true, ...base }
}

function applyDefault(
  def: z.ZodDefaultDef<z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  const inner = convert(def.innerType, definitions, visited, examples)
  return { ...inner, default: def.defaultValue(), ...base }
}

function applyUnion(
  typeName: string,
  def: z.ZodUnionDef<ReadonlyArray<z.ZodType<unknown>>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  const options = (def.options ?? []) as ReadonlyArray<z.ZodType<unknown>>
  const variants = options.map(opt => convert(opt, definitions, visited, examples))
  return { ...base, [typeName === 'ZodDiscriminatedUnion' ? 'oneOf' : 'anyOf']: variants }
}

function applyIntersection(
  def: z.ZodIntersectionDef<z.ZodType<unknown>, z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  return {
    ...base,
    allOf: [
      convert(def.left, definitions, visited, examples),
      convert(def.right, definitions, visited, examples),
    ],
  }
}

function applyRecord(
  def: z.ZodRecordDef<z.ZodType<unknown>, z.ZodType<unknown>>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  return {
    ...base,
    type: 'object',
    additionalProperties: convert(def.valueType, definitions, visited, examples),
  }
}

function applyTuple(
  def: z.ZodTupleDef<ReadonlyArray<z.ZodType<unknown>>, unknown>,
  base: OpenApiSchema,
  definitions: Map<string, OpenApiSchema>,
  visited: WeakSet<object>,
  examples: WeakMap<object, unknown> | undefined,
): OpenApiSchema {
  return {
    ...base,
    type: 'array',
    items: def.items.map(item => convert(item, definitions, visited, examples)),
    minItems: def.items.length,
    maxItems: def.items.length,
  }
}
