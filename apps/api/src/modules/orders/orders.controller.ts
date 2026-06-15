import { Controller, Get, Post, Patch, Param, Query, Body } from '@nestjs/common'
import { OrdersService } from './orders.service'

@Controller({ path: 'orders', version: '1' })
export class OrdersController {
  constructor(private readonly service: OrdersService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('customerId') customerId?: string, @Query('q') q?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return { data: await this.service.list({ status, customerId, q, page: page ? Number(page) : undefined, limit: limit ? Number(limit) : undefined }) }
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getById(id) }
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return { data: await this.service.create(body as never) }
  }

  @Patch(':id/status')
  async updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return { data: await this.service.updateStatus(id, status) }
  }
}
