import { Controller, Get, Post, Param, Body } from '@nestjs/common'
import { LoyaltyService } from './loyalty.service'

@Controller({ path: 'loyalty', version: '1' })
export class LoyaltyController {
  constructor(private readonly service: LoyaltyService) {}

  @Get('points/:customerId')
  async getPoints(@Param('customerId') customerId: string) {
    return { data: await this.service.getPoints(customerId) }
  }

  @Post('points/:customerId/award')
  async awardPoints(@Param('customerId') customerId: string, @Body('amount') amount: number, @Body('description') description?: string) {
    return { data: await this.service.awardPoints(customerId, amount, description) }
  }

  @Post('points/:customerId/redeem')
  async redeemPoints(@Param('customerId') customerId: string, @Body('amount') amount: number, @Body('rewardId') rewardId: string) {
    return { data: await this.service.redeemPoints(customerId, amount, rewardId) }
  }

  @Get('rewards')
  async listRewards() {
    return { data: await this.service.listRewards() }
  }
}
