import { Injectable } from '@nestjs/common'
import { PrismaService } from '../../common/prisma/prisma.service'
import { NotFoundError } from '@ecom/errors'

@Injectable()
export class CartService {
  constructor(private readonly prisma: PrismaService) {}

  async getOrCreate(customerId?: string, sessionId?: string) {
    const where = customerId ? { customerId } : { sessionId }
    let cart = await this.prisma.cart.findFirst({ where, include: { items: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } } } })
    if (!cart) {
      cart = await this.prisma.cart.create({
        data: { customerId, sessionId },
        include: { items: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } } },
      })
    }
    return cart
  }

  async addItem(cartId: string, productId: string, variantId: string | undefined, quantity: number, price: number) {
    const existing = await this.prisma.cartItem.findFirst({ where: { cartId, productId, variantId } })
    if (existing) {
      return this.prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: existing.quantity + quantity } })
    }
    return this.prisma.cartItem.create({ data: { cartId, productId, variantId, quantity, price } })
  }

  async updateItemQuantity(itemId: string, quantity: number) {
    if (quantity <= 0) return this.removeItem(itemId)
    return this.prisma.cartItem.update({ where: { id: itemId }, data: { quantity } })
  }

  async removeItem(itemId: string) {
    return this.prisma.cartItem.delete({ where: { id: itemId } })
  }

  async clearCart(cartId: string) {
    await this.prisma.cartItem.deleteMany({ where: { cartId } })
  }

  async mergeCarts(sourceCartId: string, targetCartId: string) {
    const sourceItems = await this.prisma.cartItem.findMany({ where: { cartId: sourceCartId } })
    for (const item of sourceItems) {
      await this.addItem(targetCartId, item.productId, item.variantId ?? undefined, item.quantity, Number(item.price))
    }
    await this.prisma.cart.delete({ where: { id: sourceCartId } })
  }
}
