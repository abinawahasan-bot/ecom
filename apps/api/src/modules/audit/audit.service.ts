import { Injectable, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { Prisma, AuditLog } from '@prisma/client'
import { PrismaService } from '../../common/prisma/prisma.service'

export type AuditActorType = 'customer' | 'admin' | 'system' | 'anonymous'

export interface AuditLogEntry {
  actorType: AuditActorType
  actorId?: string | null
  actorEmail?: string | null
  action: string
  targetType: string
  targetId?: string | null
  description?: string | null
  metadata?: Record<string, unknown>
  ip?: string | null
  userAgent?: string | null
  requestId?: string | null
  sessionId?: string | null
}

export interface AuditQuery {
  actorType?: AuditActorType
  actorId?: string
  targetType?: string
  targetId?: string
  action?: string
  from?: Date
  to?: Date
  cursor?: string
  limit?: number
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name)

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  async log(entry: AuditLogEntry): Promise<AuditLog> {
    return this.prisma.auditLog.create({
      data: {
        actorType: entry.actorType,
        actorId: entry.actorId ?? null,
        actorEmail: entry.actorEmail ?? null,
        action: entry.action,
        targetType: entry.targetType,
        targetId: entry.targetId ?? null,
        description: entry.description ?? null,
        metadata: (entry.metadata ?? {}) as Prisma.InputJsonValue,
        ip: entry.ip ?? null,
        userAgent: entry.userAgent ?? null,
        requestId: entry.requestId ?? null,
        sessionId: entry.sessionId ?? null,
      },
    })
  }

  async logMany(entries: AuditLogEntry[]): Promise<number> {
    if (entries.length === 0) return 0
    const data = entries.map(entry => ({
      actorType: entry.actorType,
      actorId: entry.actorId ?? null,
      actorEmail: entry.actorEmail ?? null,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId ?? null,
      description: entry.description ?? null,
      metadata: (entry.metadata ?? {}) as Prisma.InputJsonValue,
      ip: entry.ip ?? null,
      userAgent: entry.userAgent ?? null,
      requestId: entry.requestId ?? null,
      sessionId: entry.sessionId ?? null,
    }))
    const result = await this.prisma.auditLog.createMany({ data, skipDuplicates: true })
    return result.count
  }

  async query(params: AuditQuery): Promise<{ items: AuditLog[]; nextCursor: string | null }> {
    const limit = Math.min(params.limit ?? 50, 200)
    const where: Prisma.AuditLogWhereInput = {}
    if (params.actorType) where.actorType = params.actorType
    if (params.actorId) where.actorId = params.actorId
    if (params.targetType) where.targetType = params.targetType
    if (params.targetId) where.targetId = params.targetId
    if (params.action) where.action = params.action
    if (params.from || params.to) {
      where.createdAt = {}
      if (params.from) (where.createdAt as { gte?: Date }).gte = params.from
      if (params.to) (where.createdAt as { lte?: Date }).lte = params.to
    }

    const items = await this.prisma.auditLog.findMany({
      where,
      orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
      take: limit + 1,
      ...(params.cursor ? { cursor: { id: params.cursor }, skip: 1 } : {}),
    })
    const hasMore = items.length > limit
    return {
      items: hasMore ? items.slice(0, limit) : items,
      nextCursor: hasMore ? items[limit - 1]!.id : null,
    }
  }
}
