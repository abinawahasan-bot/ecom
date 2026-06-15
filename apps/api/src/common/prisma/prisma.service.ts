import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { PrismaClient, Prisma } from '@prisma/client'

@Injectable()
export class PrismaService extends PrismaClient<Prisma.PrismaClientOptions, 'query' | 'info' | 'warn' | 'error'> implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name)
  private static queryLogCount = 0

  constructor(config: ConfigService) {
    const nodeEnv = config.get<string>('NODE_ENV', 'development')
    const isProduction = nodeEnv === 'production'

    const logLevels: ('query' | 'info' | 'warn' | 'error')[] = isProduction
      ? ['error', 'warn']
      : ['query', 'info', 'warn', 'error']

    super({
      log: [
        ...logLevels.map(level => ({ level, emit: 'event' as const })),
        { level: 'query', emit: 'event' as const },
      ],
      datasources: {
        db: {
          url: config.getOrThrow<string>('DATABASE_URL'),
        },
      },
      errorFormat: isProduction ? 'minimal' : 'pretty',
    })
  }

  async onModuleInit(): Promise<void> {
    const nodeEnv = process.env.NODE_ENV ?? 'development'
    const isProduction = nodeEnv === 'production'

    this.$on('query', (event) => {
      if (isProduction) return
      PrismaService.queryLogCount += 1
      if (PrismaService.queryLogCount % 200 === 0) {
        this.logger.log(`[prisma] executed ${PrismaService.queryLogCount} queries`)
      }
    })

    this.$on('warn', (event) => {
      this.logger.warn(`[prisma] ${event.message}`)
    })

    this.$on('error', (event) => {
      this.logger.error(`[prisma] ${event.message}`)
    })

    await this.$connect()
    this.logger.log('[prisma] connected to database')
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect()
    this.logger.log('[prisma] disconnected from database')
  }

  async ping(): Promise<boolean> {
    try {
      await this.$queryRaw`SELECT 1`
      return true
    } catch {
      return false
    }
  }

  async withTransaction<T>(fn: (tx: Prisma.TransactionClient) => Promise<T>): Promise<T> {
    return this.$transaction(fn, { maxWait: 5000, timeout: 10000 })
  }

  async setSessionContext(params: { userId?: string; adminId?: string; bypassRls?: boolean }): Promise<void> {
    const lines: string[] = []
    if (params.userId) lines.push(`app.user_id = '${params.userId}'`)
    if (params.adminId) lines.push(`app.admin_id = '${params.adminId}'`)
    if (params.bypassRls) lines.push(`app.bypass_rls = 'on'`)
    if (lines.length === 0) return
    await this.$executeRawUnsafe(`SET LOCAL ${lines.join(', ')}`)
  }

  async cleanDatabase(): Promise<void> {
    if (process.env.NODE_ENV === 'production') {
      throw new Error('cleanDatabase is not allowed in production')
    }
    const tablenames = await this.$queryRaw<Array<{ tablename: string }>>`
      SELECT tablename FROM pg_tables WHERE schemaname='public'
    `
    const tables = tablenames
      .map(({ tablename }) => tablename)
      .filter(name => name !== '_prisma_migrations')
      .map(name => `"public"."${name}"`)
      .join(', ')
    if (tables.length > 0) {
      await this.$executeRawUnsafe(`TRUNCATE TABLE ${tables} CASCADE;`)
    }
  }
}
