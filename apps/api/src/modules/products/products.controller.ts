import { Controller, Get, Post, Patch, Delete, Body, Param, Query } from '@nestjs/common'
import { ProductsService } from './products.service'

@Controller({ path: 'products', version: '1' })
export class ProductsController {
  constructor(private readonly service: ProductsService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('categoryId') categoryId?: string, @Query('q') q?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return { data: await this.service.list({ status, categoryId, q, page: page ? Number(page) : undefined, limit: limit ? Number(limit) : undefined }) }
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getById(id) }
  }

  @Get('slug/:slug')
  async getBySlug(@Param('slug') slug: string) {
    return { data: await this.service.getBySlug(slug) }
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return { data: await this.service.create(body as never) }
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.update(id, body as never) }
  }

  @Delete(':id')
  async delete(@Param('id') id: string) {
    await this.service.delete(id)
    return { data: { message: 'Deleted' } }
  }

  @Get('categories/list')
  async listCategories() {
    return { data: await this.service.listCategories() }
  }

  @Post('categories')
  async createCategory(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createCategory(body as never) }
  }

  @Patch('categories/:id')
  async updateCategory(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updateCategory(id, body as never) }
  }

  @Delete('categories/:id')
  async deleteCategory(@Param('id') id: string) {
    await this.service.deleteCategory(id)
    return { data: { message: 'Deleted' } }
  }
}
