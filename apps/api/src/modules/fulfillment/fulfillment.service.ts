import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class FulfillmentService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; orderId?: string; page?: number; limit?: number }) {
    const where: Prisma.FulfillmentWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.orderId) where.orderId = params.orderId

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.fulfillment.findMany({ where, skip: (page - 1) * limit, take: limit, include: { items: true, tracking: { orderBy: { timestamp: 'desc' } } }, orderBy: { createdAt: 'desc' } }),
      this.prisma.fulfillment.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const fulfillment = await this.prisma.fulfillment.findUnique({ where: { id }, include: { items: true, tracking: { orderBy: { timestamp: 'desc' } } } })
    if (!fulfillment) throw new NotFoundError(`Fulfillment ${id} not found`)
    return fulfillment
  }

  async create(data: Prisma.FulfillmentCreateInput) {
    return this.prisma.fulfillment.create({ data })
  }

  async ship(id: string, carrier: string, trackingNumber: string, trackingUrl?: string) {
    return this.prisma.fulfillment.update({
      where: { id },
      data: { status: 'SHIPPED', carrier, trackingNumber, trackingUrl, shippedAt: new Date() },
    })
  }

  async deliver(id: string) {
    return this.prisma.fulfillment.update({ where: { id }, data: { status: 'DELIVERED', deliveredAt: new Date() } })
  }

  async addTrackingEvent(fulfillmentId: string, status: string, location?: string, description?: string) {
    return this.prisma.trackingEvent.create({ data: { fulfillmentId, status, location, description } })
  }
}
