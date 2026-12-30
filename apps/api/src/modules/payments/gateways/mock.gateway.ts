import { Injectable } from '@nestjs/common';
import { PaymentGateway, InitiatePaymentParams, InitiatePaymentResult, VerifyWebhookResult } from '../payment-gateway.interface';
import { PaymentStatus } from '@alerte-residence/shared';

@Injectable()
export class MockGateway implements PaymentGateway {
  async initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const returnBase = params.returnUrl || 'http://localhost:3000/abonnement/retour';
    const separator = returnBase.includes('?') ? '&' : '?';
    // URL vers le simulateur de paiement interactif intégré au frontend
    const simulatorUrl = `${returnBase}${separator}mock=1`;

    return {
      paymentUrl: simulatorUrl,
      gatewayReference: `MOCK_GW_${Date.now()}`,
      rawResponse: { mode: 'mock', success: true },
    };
  }

  async verifyWebhook(headers: Record<string, any>, body: Record<string, any>): Promise<VerifyWebhookResult> {
    const transactionReference = body.cpm_trans_id || body.transactionReference || `TR_${Date.now()}`;
    // Le simulateur envoie 'REFUSED' (comme CinetPay) pour un paiement refusé.
    const failureStatuses = ['FAILED', 'REFUSED'];
    const isFailure = failureStatuses.includes(body.status) || failureStatuses.includes(body.cpm_trans_status);
    const status = isFailure ? PaymentStatus.FAILED : PaymentStatus.SUCCESS;

    return {
      isValid: true,
      transactionReference,
      gatewayReference: `MOCK_PAY_${Date.now()}`,
      status,
      amountCfa: body.amountCfa ? parseInt(body.amountCfa, 10) : undefined,
      rawPayload: body,
    };
  }
}
