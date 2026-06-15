import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common'
import { FinanceService } from './finance.service'

@Controller({ path: 'finance', version: '1' })
export class FinanceController {
  constructor(private readonly service: FinanceService) {}

  @Get('transactions')
  async listTransactions(@Query('status') status?: string, @Query('type') type?: string) {
    return { data: await this.service.listTransactions({ status, type }) }
  }

  @Get('transactions/:id')
  async getTransaction(@Param('id') id: string) {
    return { data: await this.service.getTransaction(id) }
  }

  @Post('transactions')
  async createTransaction(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createTransaction(body as never) }
  }

  @Get('invoices')
  async listInvoices(@Query('status') status?: string, @Query('customerId') customerId?: string) {
    return { data: await this.service.listInvoices({ status, customerId }) }
  }

  @Post('invoices')
  async createInvoice(@Body() body: Record<string, unknown>) {
    return { data: await this.service.createInvoice(body as never) }
  }

  @Post('invoices/:id/pay')
  async payInvoice(@Param('id') id: string) {
    return { data: await this.service.payInvoice(id) }
  }

  @Get('payouts')
  async listPayouts(@Query('status') status?: string) {
    return { data: await this.service.listPayouts({ status }) }
  }

  @Get('tax-rates')
  async listTaxRates() {
    return { data: await this.service.listTaxRates() }
  }

  @Get('stats')
  async getStats() {
    return { data: await this.service.getStats() }
  }
}
