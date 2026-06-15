import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'

@Injectable()
export class RecommendationsService {
  constructor(private readonly prisma: PrismaService) {}

  async listSegments() {
    return this.prisma.customerSegment.findMany({ orderBy: { createdAt: 'desc' } })
  }

  async getSegment(id: string) {
    const segment = await this.prisma.customerSegment.findUnique({ where: { id } })
    if (!segment) throw new NotFoundError(`Segment ${id} not found`)
    return segment
  }

  async createSegment(data: { code: string; name: string; description?: string; criteria?: Record<string, unknown> }) {
    return this.prisma.customerSegment.create({ data })
  }

  async deleteSegment(id: string) {
    await this.getSegment(id)
    return this.prisma.customerSegment.delete({ where: { id } })
  }

  async getRecommendations(customerId: string, limit = 10) {
    const recentOrders = await this.prisma.order.findMany({ where: { customerId }, include: { lines: true }, orderBy: { createdAt: 'desc' }, take: 5 })
    const purchasedProductIds = recentOrders.flatMap(o => o.lines.map(l => l.productId))
    const recommendations = await this.prisma.product.findMany({
      where: { id: { notIn: purchasedProductIds.length > 0 ? purchasedProductIds : [] }, status: 'ACTIVE' },
      take: limit,
      orderBy: { totalReviews: 'desc' },
      include: { images: { where: { isPrimary: true }, take: 1 } },
    })
    return recommendations
  }
}
