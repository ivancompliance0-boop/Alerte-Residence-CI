import { Controller, Post, Body, Headers, Req, HttpCode, HttpStatus, UsePipes } from '@nestjs/common';
import { Request } from 'express';
import { PaymentsService } from './payments.service';
import { Public, CurrentUser } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateSubscriptionSchema, CreateSubscriptionDto } from '@alerte-residence/shared';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  @UsePipes(new ZodValidationPipe(CreateSubscriptionSchema))
  async createCheckout(@Body() dto: CreateSubscriptionDto, @CurrentUser() user: any) {
    return this.paymentsService.createSubscriptionCheckout(dto, user);
  }

  @Public()
  @Post('webhook/cinetpay')
  @HttpCode(HttpStatus.OK)
  async handleCinetPayWebhook(@Headers() headers: Record<string, any>, @Body() body: Record<string, any>) {
    return this.paymentsService.handleWebhook(headers, body);
  }

  @Public()
  @Post('mock/simulate')
  @HttpCode(HttpStatus.OK)
  async simulatePayment(
    @Body('transactionReference') transactionReference: string,
    @Body('success') success: boolean = true,
  ) {
    return this.paymentsService.simulateMockPayment(transactionReference, success);
  }
}
