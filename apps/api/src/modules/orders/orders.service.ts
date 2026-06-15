import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; customerId?: string; q?: string; page?: number; limit?: number }) {
    const where: Prisma.OrderWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.customerId) where.customerId = params.customerId
    if (params.q) where.orderNumber = { contains: params.q, mode: 'insensitive' }

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.order.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: { lines: true, payments: true, fulfillments: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.order.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: { lines: { include: { product: true } }, payments: true, fulfillments: { include: { items: true, tracking: true } }, timeline: { orderBy: { createdAt: 'asc' } }, refunds: true },
    })
    if (!order) throw new NotFoundError(`Order ${id} not found`)
    return order
  }

  async create(data: Prisma.OrderCreateInput) {
    return this.prisma.order.create({ data })
  }

  async updateStatus(id: string, status: string) {
    await this.getById(id)
    return this.prisma.order.update({ where: { id }, data: { status: status as never } })
  }

  async addTimelineEntry(orderId: string, event: string, note?: string) {
    await this.getById(orderId)
    return this.prisma.orderTimeline.create({ data: { orderId, event, note } })
  }
}
