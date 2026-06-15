import { Controller, Get, Post, Patch, Delete, Param, Query, Body } from '@nestjs/common'
import { InventoryService } from './inventory.service'

@Controller({ path: 'inventory', version: '1' })
export class InventoryController {
  constructor(private readonly service: InventoryService) {}

  @Get('skus')
  async listSkus(@Query('status') status?: string, @Query('q') q?: string) {
    return { data: await this.service.listSkus({ status, q }) }
  }

  @Get('skus/:id')
  async getSku(@Param('id') id: string) {
    return { data: await this.service.getSku(id) }
  }

  @Post('skus')
  async createSku(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createSku(body as never) }
  }

  @Patch('skus/:id')
  async updateSku(@Param('id') id: string, @Body() body: Record<string, unknown>) {
    return { data: await this.service.updateSku(id, body as never) }
  }

  @Get('warehouses')
  async listWarehouses() {
    return { data: await this.service.listWarehouses() }
  }

  @Get('warehouses/:id')
  async getWarehouse(@Param('id') id: string) {
    return { data: await this.service.getWarehouse(id) }
  }

  @Post('warehouses')
  async createWarehouse(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createWarehouse(body as never) }
  }

  @Post('stock/adjust')
  async adjustStock(@Body('skuId') skuId: string, @Body('warehouseId') warehouseId: string, @Body('delta') delta: number) {
    return { data: await this.service.adjustStock(skuId, warehouseId, delta) }
  }

  @Get('alerts')
  async listAlerts(@Query('status') status?: string) {
    return { data: await this.service.listAlerts({ status }) }
  }
}
