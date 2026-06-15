import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async listSkus(params: { status?: string; q?: string; page?: number; limit?: number }) {
    const where: Prisma.SkuWhereInput = {}
    if (params.status) where.status = params.status
    if (params.q) where.OR = [{ code: { contains: params.q, mode: 'insensitive' } }, { name: { contains: params.q, mode: 'insensitive' } }]

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.sku.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.sku.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getSku(id: string) {
    const sku = await this.prisma.sku.findUnique({ where: { id }, include: { stockLevels: { include: { warehouse: true } } } })
    if (!sku) throw new NotFoundError(`SKU ${id} not found`)
    return sku
  }

  async createSku(data: Prisma.SkuCreateInput) {
    return this.prisma.sku.create({ data })
  }

  async updateSku(id: string, data: Prisma.SkuUpdateInput) {
    await this.getSku(id)
    return this.prisma.sku.update({ where: { id }, data })
  }

  async listWarehouses() {
    return this.prisma.warehouse.findMany({ orderBy: { name: 'asc' } })
  }

  async getWarehouse(id: string) {
    const wh = await this.prisma.warehouse.findUnique({ where: { id }, include: { stockLevels: { include: { sku: true } } } })
    if (!wh) throw new NotFoundError(`Warehouse ${id} not found`)
    return wh
  }

  async createWarehouse(data: Prisma.WarehouseCreateInput) {
    return this.prisma.warehouse.create({ data })
  }

  async getStockLevel(skuId: string, warehouseId: string) {
    return this.prisma.stockLevel.findUnique({ where: { skuId_warehouseId: { skuId, warehouseId } } })
  }

  async adjustStock(skuId: string, warehouseId: string, delta: number) {
    const existing = await this.getStockLevel(skuId, warehouseId)
    if (!existing) {
      return this.prisma.stockLevel.create({
        data: { skuId, warehouseId, onHand: delta, available: delta },
      })
    }
    return this.prisma.stockLevel.update({
      where: { skuId_warehouseId: { skuId, warehouseId } },
      data: { onHand: existing.onHand + delta, available: existing.available + delta },
    })
  }

  async listAlerts(params: { status?: string; page?: number; limit?: number }) {
    const where: Prisma.LowStockAlertWhereInput = {}
    if (params.status) where.status = params.status as never

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.lowStockAlert.findMany({ where, skip: (page - 1) * limit, take: limit, include: { sku: true, warehouse: true }, orderBy: { triggeredAt: 'desc' } }),
      this.prisma.lowStockAlert.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }
}
