import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class FinanceService {
  constructor(private readonly prisma: PrismaService) {}

  async listTransactions(params: { status?: string; type?: string; page?: number; limit?: number }) {
    const where: Prisma.FinanceTransactionWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.type) where.type = params.type

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.financeTransaction.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.financeTransaction.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getTransaction(id: string) {
    const tx = await this.prisma.financeTransaction.findUnique({ where: { id }, include: { ledgerEntries: true } })
    if (!tx) throw new NotFoundError(`Transaction ${id} not found`)
    return tx
  }

  async createTransaction(data: Prisma.FinanceTransactionCreateInput) {
    return this.prisma.financeTransaction.create({ data })
  }

  async listInvoices(params: { status?: string; customerId?: string; page?: number; limit?: number }) {
    const where: Prisma.InvoiceWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.customerId) where.customerId = params.customerId

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.invoice.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.invoice.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async createInvoice(data: Prisma.InvoiceCreateInput) {
    return this.prisma.invoice.create({ data })
  }

  async payInvoice(id: string) {
    return this.prisma.invoice.update({ where: { id }, data: { status: 'PAID', paidAt: new Date() } })
  }

  async listPayouts(params: { status?: string; page?: number; limit?: number }) {
    const where: Prisma.PayoutWhereInput = {}
    if (params.status) where.status = params.status as never

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.payout.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.payout.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async listTaxRates() {
    return this.prisma.taxRate.findMany({ where: { isActive: true } })
  }

  async getStats() {
    const [transactionCount, invoiceCount, payoutCount, totalRevenue] = await Promise.all([
      this.prisma.financeTransaction.count(),
      this.prisma.invoice.count(),
      this.prisma.payout.count(),
      this.prisma.financeTransaction.aggregate({ _sum: { amount: true }, where: { status: 'SETTLED' } }),
    ])
    return { transactionCount, invoiceCount, payoutCount, totalRevenue: totalRevenue._sum.amount ?? 0n }
  }
}
