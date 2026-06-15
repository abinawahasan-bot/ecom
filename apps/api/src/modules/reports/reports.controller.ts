import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common'
import { ReportsService } from './reports.service'

@Controller({ path: 'reports', version: '1' })
export class ReportsController {
  constructor(private readonly service: ReportsService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('category') category?: string) {
    return { data: await this.service.list({ status, category }) }
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getById(id) }
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return { data: await this.service.create(body as never) }
  }

  @Post(':id/run')
  async run(@Param('id') id: string) {
    return { data: await this.service.runReport(id) }
  }

  @Get('runs/:runId')
  async getRun(@Param('runId') runId: string) {
    return { data: await this.service.getRun(runId) }
  }
}
