import { Controller, Get, Post, Patch, Delete, Param, Query, Body } from '@nestjs/common'
import { CartService } from './cart.service'

@Controller({ path: 'cart', version: '1' })
export class CartController {
  constructor(private readonly service: CartService) {}

  @Get()
  async get(@Query('customerId') customerId?: string, @Query('sessionId') sessionId?: string) {
    return { data: await this.service.getOrCreate(customerId, sessionId) }
  }

  @Post(':cartId/items')
  async addItem(@Param('cartId') cartId: string, @Body('productId') productId: string, @Body('variantId') variantId?: string, @Body('quantity') quantity = 1, @Body('price') price = 0) {
    return { data: await this.service.addItem(cartId, productId, variantId, quantity, price) }
  }

  @Patch('items/:itemId')
  async updateItem(@Param('itemId') itemId: string, @Body('quantity') quantity: number) {
    return { data: await this.service.updateItemQuantity(itemId, quantity) }
  }

  @Delete('items/:itemId')
  async removeItem(@Param('itemId') itemId: string) {
    await this.service.removeItem(itemId)
    return { data: { message: 'Removed' } }
  }

  @Delete(':cartId')
  async clearCart(@Param('cartId') cartId: string) {
    await this.service.clearCart(cartId)
    return { data: { message: 'Cleared' } }
  }
}
