import { Injectable } from '@nestjs/common';
import { PaymentGateway, InitiatePaymentParams, InitiatePaymentResult, VerifyWebhookResult } from '../payment-gateway.interface';
import { PaymentStatus } from '@alerte-residence/shared';

@Injectable()
export class MockGateway implements PaymentGateway {
  async initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const returnBase = params.returnUrl || 'http://localhost:3000/abonnement/retour';
    const separator = returnBase.includes('?') ? '&' : '?';
    // URL vers le simulateur de paiement interactif intégré au frontend
    const simulatorUrl = `${returnBase}${separator}ref=${params.transactionReference}&amount=${params.amountCfa}&plan=${params.metadata?.plan || ''}&method=${params.paymentMethod}&mock=1`;

    return {
      paymentUrl: simulatorUrl,
      gatewayReference: `MOCK_GW_${Date.now()}`,
      rawResponse: { mode: 'mock', success: true },
    };
  }

  async verifyWebhook(headers: Record<string, any>, body: Record<string, any>): Promise<VerifyWebhookResult> {
    const transactionReference = body.cpm_trans_id || body.transactionReference || `TR_${Date.now()}`;
    const status = body.status === 'FAILED' ? PaymentStatus.FAILED : PaymentStatus.SUCCESS;

    return {
      isValid: true,
      transactionReference,
      gatewayReference: `MOCK_PAY_${Date.now()}`,
      status,
      amountCfa: body.amountCfa ? parseInt(body.amountCfa, 10) : 5000,
      rawPayload: body,
    };
  }
}
