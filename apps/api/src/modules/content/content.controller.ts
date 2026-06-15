import { Controller, Get, Post, Patch, Delete, Param, Query, Body } from '@nestjs/common'
import { ContentService } from './content.service'

@Controller({ path: 'content', version: '1' })
export class ContentController {
  constructor(private readonly service: ContentService) {}

  // Blog
  @Get('blog')
  async listBlog(@Query('status') status?: string, @Query('category') category?: string) {
    return { data: await this.service.listBlogArticles({ status, category }) }
  }

  @Get('blog/:id')
  async getBlog(@Param('id') id: string) {
    return { data: await this.service.getBlogArticle(id) }
  }

  @Post('blog')
  async createBlog(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createBlogArticle(body as never) }
  }

  @Patch('blog/:id')
  async updateBlog(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updateBlogArticle(id, body as never) }
  }

  // Banners
  @Get('banners')
  async listBanners(@Query('placement') placement?: string) {
    return { data: await this.service.listBanners(placement) }
  }

  @Post('banners')
  async createBanner(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createBanner(body as never) }
  }

  @Patch('banners/:id')
  async updateBanner(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updateBanner(id, body as never) }
  }

  // Campaigns
  @Get('campaigns')
  async listCampaigns(@Query('status') status?: string) {
    return { data: await this.service.listCampaigns({ status }) }
  }

  @Post('campaigns')
  async createCampaign(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createCampaign(body as never) }
  }

  @Patch('campaigns/:id')
  async updateCampaign(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updateCampaign(id, body as never) }
  }

  // FAQ
  @Get('faq')
  async listFaq(@Query('status') status?: string, @Query('locale') locale?: string, @Query('categoryId') categoryId?: string) {
    return { data: await this.service.listFaqItems({ status, locale, categoryId }) }
  }

  @Get('faq/categories')
  async listFaqCategories() {
    return { data: await this.service.listFaqCategories() }
  }

  @Get('faq/:id')
  async getFaq(@Param('id') id: string) {
    return { data: await this.service.getFaqItem(id) }
  }

  @Post('faq')
  async createFaq(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createFaqItem(body as never) }
  }

  // Pages
  @Get('pages')
  async listPages(@Query('status') status?: string, @Query('locale') locale?: string) {
    return { data: await this.service.listPages({ status, locale }) }
  }

  @Get('pages/:id')
  async getPage(@Param('id') id: string) {
    return { data: await this.service.getPage(id) }
  }

  @Post('pages')
  async createPage(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createPage(body as never) }
  }

  @Patch('pages/:id')
  async updatePage(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updatePage(id, body as never) }
  }
}
