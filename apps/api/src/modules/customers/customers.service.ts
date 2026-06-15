import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class CustomersService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; q?: string; page?: number; limit?: number }) {
    const where: Prisma.CustomerWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.q) where.OR = [{ email: { contains: params.q, mode: 'insensitive' } }, { firstName: { contains: params.q, mode: 'insensitive' } }, { lastName: { contains: params.q, mode: 'insensitive' } }]

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.customer.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: { addresses: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.customer.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const customer = await this.prisma.customer.findUnique({
      where: { id },
      include: { addresses: true, notes: { orderBy: { createdAt: 'desc' } }, activities: { orderBy: { createdAt: 'desc' }, take: 20 } },
    })
    if (!customer) throw new NotFoundError(`Customer ${id} not found`)
    return customer
  }

  async update(id: string, data: Prisma.CustomerUpdateInput) {
    await this.getById(id)
    return this.prisma.customer.update({ where: { id }, data })
  }

  async addNote(customerId: string, author: string, body: string, visibility = 'internal') {
    await this.getById(customerId)
    return this.prisma.customerNote.create({ data: { customerId, author, body, visibility } })
  }

  async addActivity(customerId: string, type: string, data?: Record<string, unknown>) {
    await this.getById(customerId)
    return this.prisma.customerActivity.create({ data: { customerId, type, data: data ?? null } })
  }

  async getByEmail(email: string) {
    return this.prisma.customer.findUnique({ where: { email }, include: { addresses: true } })
  }
}
