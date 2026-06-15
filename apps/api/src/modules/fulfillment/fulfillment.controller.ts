import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common'
import { FulfillmentService } from './fulfillment.service'

@Controller({ path: 'fulfillment', version: '1' })
export class FulfillmentController {
  constructor(private readonly service: FulfillmentService) {}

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

  @Post(':id/ship')
  async ship(@Param('id') id: string, @Body('carrier') carrier: string, @Body('trackingNumber') trackingNumber: string, @Body('trackingUrl') trackingUrl?: string) {
    return { data: await this.service.ship(id, carrier, trackingNumber, trackingUrl) }
  }

  @Post(':id/deliver')
  async deliver(@Param('id') id: string) {
    return { data: await this.service.deliver(id) }
  }

  @Post(':id/tracking')
  async addTracking(@Param('id') id: string, @Body('status') status: string, @Body('location') location?: string, @Body('description') description?: string) {
    return { data: await this.service.addTrackingEvent(id, status, location, description) }
  }
}
