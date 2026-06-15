import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class ProductsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(params: { status?: string; categoryId?: string; q?: string; page?: number; limit?: number }) {
    const where: Prisma.ProductWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.categoryId) where.categories = { some: { categoryId: params.categoryId } }
    if (params.q) where.OR = [{ name: { contains: params.q, mode: 'insensitive' } }, { slug: { contains: params.q, mode: 'insensitive' } }]

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.product.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        include: { images: { orderBy: { sort: 'asc' } }, variants: true, categories: { include: { category: true } } },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.product.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getById(id: string) {
    const product = await this.prisma.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sort: 'asc' } }, variants: true, options: true, reviews: true, categories: { include: { category: true } } },
    })
    if (!product) throw new NotFoundError(`Product ${id} not found`)
    return product
  }

  async getBySlug(slug: string) {
    const product = await this.prisma.product.findUnique({
      where: { slug },
      include: { images: { orderBy: { sort: 'asc' } }, variants: true, options: true, reviews: { where: { status: 'APPROVED' } }, categories: { include: { category: true } } },
    })
    if (!product) throw new NotFoundError(`Product ${slug} not found`)
    return product
  }

  async create(data: Prisma.ProductCreateInput) {
    return this.prisma.product.create({ data })
  }

  async update(id: string, data: Prisma.ProductUpdateInput) {
    await this.getById(id)
    return this.prisma.product.update({ where: { id }, data })
  }

  async delete(id: string) {
    await this.getById(id)
    return this.prisma.product.delete({ where: { id } })
  }

  async listCategories() {
    return this.prisma.category.findMany({ where: { isActive: true }, orderBy: { sortOrder: 'asc' }, include: { children: true } })
  }

  async createCategory(data: Prisma.CategoryCreateInput) {
    return this.prisma.category.create({ data })
  }

  async updateCategory(id: string, data: Prisma.CategoryUpdateInput) {
    return this.prisma.category.update({ where: { id }, data })
  }

  async deleteCategory(id: string) {
    return this.prisma.category.delete({ where: { id } })
  }
}
