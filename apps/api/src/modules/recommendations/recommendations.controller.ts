import { Controller, Get, Post, Delete, Param, Body, Query } from '@nestjs/common'
import { RecommendationsService } from './recommendations.service'

@Controller({ path: 'recommendations', version: '1' })
export class RecommendationsController {
  constructor(private readonly service: RecommendationsService) {}

  @Get('segments')
  async listSegments() {
    return { data: await this.service.listSegments() }
  }

  @Get('segments/:id')
  async getSegment(@Param('id') id: string) {
    return { data: await this.service.getSegment(id) }
  }

  @Post('segments')
  async createSegment(@Body() body: { code: string; name: string; description?: string; criteria?: Record<string, unknown> }) {
    return { data: await this.service.createSegment(body) }
  }

  @Delete('segments/:id')
  async deleteSegment(@Param('id') id: string) {
    await this.service.deleteSegment(id)
    return { data: { message: 'Deleted' } }
  }

  @Get(':customerId')
  async getRecommendations(@Param('customerId') customerId: string, @Query('limit') limit?: string) {
    return { data: await this.service.getRecommendations(customerId, limit ? Number(limit) : undefined) }
  }
}
