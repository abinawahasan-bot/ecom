import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common'
import { PaymentsService } from './payments.service'

@Controller({ path: 'payments', version: '1' })
export class PaymentsController {
  constructor(private readonly service: PaymentsService) {}

  @Get()
  async list(@Query('status') status?: string, @Query('orderId') orderId?: string) {
    return { data: await this.service.list({ status, orderId }) }
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    return { data: await this.service.getById(id) }
  }

  @Post()
  async create(@Body() body: Record<string, unknown>) {
    return { data: await this.service.create(body as never) }
  }

  @Post(':id/capture')
  async capture(@Param('id') id: string) {
    return { data: await this.service.capture(id) }
  }

  @Post(':id/refund')
  async refund(@Param('id') id: string, @Body('amount') amount?: number) {
    return { data: await this.service.refund(id, amount) }
  }
}
