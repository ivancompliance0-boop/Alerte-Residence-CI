import { Controller, Get, Post, All, Param, Query, Body, Headers, HttpCode, HttpStatus, Res } from '@nestjs/common';
import { Response } from 'express';
import { PaymentsService } from './payments.service';
import { Public, CurrentUser } from '../../common/decorators';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { CreateSubscriptionSchema, CreateSubscriptionDto } from '@alerte-residence/shared';

@Controller('payments')
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('checkout')
  async createCheckout(@Body(new ZodValidationPipe(CreateSubscriptionSchema)) dto: CreateSubscriptionDto, @CurrentUser() user: any) {
    return this.paymentsService.createSubscriptionCheckout(dto, user);
  }

  /**
   * Retour du guichet de paiement : le client revient ici (en GET ou en POST selon la passerelle)
   * et est renvoyé vers la page du site qui affiche le résultat. Aucun état n'est modifié ici :
   * seule la notification serveur de la passerelle valide un paiement.
   */
  @Public()
  @All('return')
  returnFromGateway(@Query('ref') ref: string, @Query('type') type: string, @Body() body: Record<string, any>, @Res() res: Response) {
    const reference = String(ref || body?.transaction_id || body?.cpm_trans_id || '').slice(0, 100);
    res.redirect(303, this.paymentsService.webReturnUrl(reference, type === 'boost' ? 'boost' : undefined));
  }

  /** Historique des paiements de l'utilisateur connecté. */
  @Get('me')
  async listMyPayments(@CurrentUser() user: any) {
    return this.paymentsService.listMyPayments(user);
  }

  /** État d'un paiement (page de retour après le guichet de paiement). */
  @Get(':reference')
  async getPaymentStatus(@Param('reference') reference: string, @CurrentUser() user: any) {
    return this.paymentsService.getPaymentStatus(reference, user);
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
