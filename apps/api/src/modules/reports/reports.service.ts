import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; category?: string; page?: number; limit?: number }) {
    const where: Prisma.ReportWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.category) where.category = params.category

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.report.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.report.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const report = await this.prisma.report.findUnique({ where: { id }, include: { runs: { orderBy: { createdAt: 'desc' }, take: 10 } } })
    if (!report) throw new NotFoundError(`Report ${id} not found`)
    return report
  }

  async create(data: Prisma.ReportCreateInput) {
    return this.prisma.report.create({ data })
  }

  async runReport(id: string) {
    await this.getById(id)
    const run = await this.prisma.reportRun.create({
      data: { reportId: id, status: 'running', startedAt: new Date() },
    })
    // Simulate completion
    await this.prisma.reportRun.update({
      where: { id: run.id },
      data: { status: 'succeeded', completedAt: new Date(), rowCount: 0 },
    })
    await this.prisma.report.update({ where: { id }, data: { lastRunAt: new Date(), runCount: { increment: 1 }, status: 'SUCCEEDED' } })
    return run
  }

  async getRun(runId: string) {
    const run = await this.prisma.reportRun.findUnique({ where: { id: runId }, include: { snapshot: true } })
    if (!run) throw new NotFoundError(`Report run ${runId} not found`)
    return run
  }
}
