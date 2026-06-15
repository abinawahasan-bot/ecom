import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'
import type { Prisma } from '@prisma/client'

@Injectable()
export class ContentService {
  constructor(private readonly prisma: PrismaService) {}

  // ─── Blog ──────────────────────────────────────────────────────

  async listBlogArticles(params: { status?: string; category?: string; page?: number; limit?: number }) {
    const where: Prisma.BlogArticleWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.category) where.category = params.category

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.blogArticle.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { publishedAt: 'desc' } }),
      this.prisma.blogArticle.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async getBlogArticle(id: string) {
    const article = await this.prisma.blogArticle.findUnique({ where: { id }, include: { comments: { where: { status: 'approved' }, orderBy: { createdAt: 'desc' } } } })
    if (!article) throw new NotFoundError(`Blog article ${id} not found`)
    return article
  }

  async createBlogArticle(data: Prisma.BlogArticleCreateInput) {
    return this.prisma.blogArticle.create({ data })
  }

  async updateBlogArticle(id: string, data: Prisma.BlogArticleUpdateInput) {
    await this.getBlogArticle(id)
    return this.prisma.blogArticle.update({ where: { id }, data })
  }

  // ─── Banners ────────────────────────────────────────────────────

  async listBanners(placement?: string) {
    const where: Prisma.BannerWhereInput = { status: 'ACTIVE' }
    if (placement) where.placement = placement
    return this.prisma.banner.findMany({ where, orderBy: { sortOrder: 'asc' } })
  }

  async createBanner(data: Prisma.BannerCreateInput) {
    return this.prisma.banner.create({ data })
  }

  async updateBanner(id: string, data: Prisma.BannerUpdateInput) {
    return this.prisma.banner.update({ where: { id }, data })
  }

  // ─── Campaigns ──────────────────────────────────────────────────

  async listCampaigns(params: { status?: string; page?: number; limit?: number }) {
    const where: Prisma.CampaignWhereInput = {}
    if (params.status) where.status = params.status as never

    const page = params.page ?? 1
    const limit = params.limit ?? 20
    const [items, total] = await Promise.all([
      this.prisma.campaign.findMany({ where, skip: (page - 1) * limit, take: limit, orderBy: { createdAt: 'desc' } }),
      this.prisma.campaign.count({ where }),
    ])
    return { items, total, page, limit, totalPages: Math.ceil(total / limit) }
  }

  async createCampaign(data: Prisma.CampaignCreateInput) {
    return this.prisma.campaign.create({ data })
  }

  async updateCampaign(id: string, data: Prisma.CampaignUpdateInput) {
    return this.prisma.campaign.update({ where: { id }, data })
  }

  // ─── FAQ ────────────────────────────────────────────────────────

  async listFaqItems(params: { status?: string; locale?: string; categoryId?: string }) {
    const where: Prisma.FaqItemWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.locale) where.locale = params.locale
    if (params.categoryId) where.categoryId = params.categoryId
    return this.prisma.faqItem.findMany({ where, orderBy: { sortOrder: 'asc' }, include: { category: true } })
  }

  async getFaqItem(id: string) {
    const item = await this.prisma.faqItem.findUnique({ where: { id }, include: { category: true } })
    if (!item) throw new NotFoundError(`FAQ item ${id} not found`)
    return item
  }

  async createFaqItem(data: Prisma.FaqItemCreateInput) {
    return this.prisma.faqItem.create({ data })
  }

  async listFaqCategories() {
    return this.prisma.faqCategory.findMany({ orderBy: { sortOrder: 'asc' }, include: { children: true } })
  }

  // ─── Static Pages ───────────────────────────────────────────────

  async listPages(params: { status?: string; locale?: string }) {
    const where: Prisma.StaticPageWhereInput = {}
    if (params.status) where.status = params.status as never
    if (params.locale) where.locale = params.locale
    return this.prisma.staticPage.findMany({ where, orderBy: { sortOrder: 'asc' } })
  }

  async getPage(id: string) {
    const page = await this.prisma.staticPage.findUnique({ where: { id }, include: { children: true } })
    if (!page) throw new NotFoundError(`Page ${id} not found`)
    return page
  }

  async getPageBySlug(slug: string) {
    const page = await this.prisma.staticPage.findUnique({ where: { slug }, include: { children: true } })
    if (!page) throw new NotFoundError(`Page ${slug} not found`)
    return page
  }

  async createPage(data: Prisma.StaticPageCreateInput) {
    return this.prisma.staticPage.create({ data })
  }

  async updatePage(id: string, data: Prisma.StaticPageUpdateInput) {
    await this.getPage(id)
    return this.prisma.staticPage.update({ where: { id }, data })
  }
}
