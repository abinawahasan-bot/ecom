import { Controller, Get, Post, Patch, Param, Query, Body } from '@nestjs/common'
import { CustomersService } from './customers.service'

@Controller({ path: 'customers', version: '1' })
export class CustomersController {
  constructor(private readonly service: CustomersService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('q') q?: string, @Query('page') page?: string, @Query('limit') limit?: string) {
    return { data: await this.service.list({ status, q, page: page ? Number(page) : undefined, limit: limit ? Number(limit) : undefined }) }
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getById(id) }
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.update(id, body as never) }
  }

  @Post(':id/notes')
  async addNote(@Param('id') id: string, @Body('author') author: string, @Body('body') body: string, @Body('visibility') visibility?: string) {
    return { data: await this.service.addNote(id, author, body, visibility) }
  }

  @Post(':id/activities')
  async addActivity(@Param('id') id: string, @Body('type') type: string, @Body('data') data?: Record<string, unknown>) {
    return { data: await this.service.addActivity(id, type, data) }
  }
}
