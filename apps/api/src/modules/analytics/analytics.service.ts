import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}

  async trackEvent(type: string, name: string, properties?: Record<string, unknown>) {
    return this.prisma.analyticsEvent.create({ data: { type, name, properties: properties ?? null } })
  }

  async getDashboard() {
    const now = new Date()
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)

    const [totalOrders, totalRevenue, totalCustomers, totalProducts, recentOrders] = await Promise.all([
      this.prisma.order.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.order.aggregate({ _sum: { total: true }, where: { createdAt: { gte: thirtyDaysAgo }, status: { not: 'CANCELLED' } } }),
      this.prisma.customer.count({ where: { createdAt: { gte: thirtyDaysAgo } } }),
      this.prisma.product.count({ where: { status: 'ACTIVE' } }),
      this.prisma.order.findMany({ take: 5, orderBy: { createdAt: 'desc' }, include: { lines: true } }),
    ])

    return {
      period: { from: thirtyDaysAgo, to: now },
      metrics: {
        totalOrders,
        totalRevenue: totalRevenue._sum.total ?? 0n,
        totalCustomers,
        totalProducts,
      },
      recentOrders,
    }
  }

  async getSalesAnalytics(params: { from?: string; to?: string; groupBy?: string }) {
    const from = params.from ? new Date(params.from) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
    const to = params.to ? new Date(params.to) : new Date()

    const orders = await this.prisma.order.findMany({
      where: { createdAt: { gte: from, lte: to }, status: { not: 'CANCELLED' } },
      orderBy: { createdAt: 'asc' },
    })

    return { from, to, orders, total: orders.length, revenue: orders.reduce((sum, o) => sum + Number(o.total), 0) }
  }
}
