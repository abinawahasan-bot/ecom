import { Controller, Get, Post, Body, Query } from '@nestjs/common'
import { AnalyticsService } from './analytics.service'

@Controller({ path: 'analytics', version: '1' })
export class AnalyticsController {
  constructor(private readonly service: AnalyticsService) {}

  @Post('events')
  async trackEvent(@Body('type') type: string, @Body('name') name: string, @Body('properties') properties?: Record<string, unknown>) {
    return { data: await this.service.trackEvent(type, name, properties) }
  }

  @Get('dashboard')
  async getDashboard() {
    return { data: await this.service.getDashboard() }
  }

  @Get('sales')
  async getSales(@Query('from') from?: string, @Query('to') to?: string) {
    return { data: await this.service.getSalesAnalytics({ from, to }) }
  }
}
