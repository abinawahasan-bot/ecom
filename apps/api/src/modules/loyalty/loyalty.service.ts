import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'

@Injectable()
export class LoyaltyService {
  constructor(private readonly prisma: PrismaService) {}

  async getPoints(customerId: string) {
    const points = await this.prisma.loyaltyPoint.findUnique({ where: { customerId }, include: { transactions: { orderBy: { createdAt: 'desc' }, take: 20 } } })
    if (!points) {
      return this.prisma.loyaltyPoint.create({ data: { customerId, balance: 0, lifetime: 0 } })
    }
    return points
  }

  async awardPoints(customerId: string, amount: number, description?: string, referenceType?: string, referenceId?: string) {
    const points = await this.getPoints(customerId)
    const updated = await this.prisma.loyaltyPoint.update({
      where: { customerId },
      data: { balance: points.balance + amount, lifetime: points.lifetime + amount },
    })
    await this.prisma.loyaltyTransaction.create({
      data: { pointsId: points.id, type: 'earn', amount, balance: updated.balance, description, referenceType, referenceId },
    })
    return updated
  }

  async redeemPoints(customerId: string, amount: number, rewardId: string) {
    const points = await this.getPoints(customerId)
    if (points.balance < amount) throw new Error('Insufficient points')

    const reward = await this.prisma.reward.findUnique({ where: { id: rewardId } })
    if (!reward) throw new NotFoundError(`Reward ${rewardId} not found`)

    const updated = await this.prisma.loyaltyPoint.update({
      where: { customerId },
      data: { balance: points.balance - amount },
    })
    await this.prisma.loyaltyTransaction.create({
      data: { pointsId: points.id, type: 'redeem', amount: -amount, balance: updated.balance, description: `Redeemed: ${reward.name}` },
    })
    await this.prisma.rewardRedemption.create({
      data: { rewardId, pointsId: points.id, customerId, pointsCost: amount, status: 'completed' },
    })
    return updated
  }

  async listRewards() {
    return this.prisma.reward.findMany({ where: { isActive: true } })
  }
}
