import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class PaymentsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; orderId?: string; page?: number; limit?: number }) {
    const where: Prisma.PaymentWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.orderId) where.orderId = params.orderId

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.payment.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.payment.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const payment = await this.prisma.payment.findUnique({ where: { id } })
    if (!payment) throw new NotFoundError(`Payment ${id} not found`)
    return payment
  }

  async create(data: Prisma.PaymentCreateInput) {
    return this.prisma.payment.create({ data })
  }

  async capture(id: string) {
    return this.prisma.payment.update({ where: { id }, data: { status: 'CAPTURED', capturedAt: new Date() } })
  }

  async refund(id: string, amount?: number) {
    const payment = await this.getById(id)
    const refundedAmount = (payment.refundedAmount ?? 0n) + BigInt(amount ?? Number(payment.amount))
    const newStatus = refundedAmount >= payment.amount ? 'REFUNDED' : 'PARTIALLY_REFUNDED'
    return this.prisma.payment.update({ where: { id }, data: { status: newStatus, refundedAmount } })
  }
}
