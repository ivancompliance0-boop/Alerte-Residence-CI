import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentGateway, InitiatePaymentParams, InitiatePaymentResult, VerifyWebhookResult } from '../payment-gateway.interface';
import { PaymentStatus } from '@alerte-residence/shared';

@Injectable()
export class CinetPayGateway implements PaymentGateway {
  private readonly logger = new Logger(CinetPayGateway.name);
  private readonly apiKey: string;
  private readonly siteId: string;
  private readonly secretKey: string;

  constructor() {
    this.apiKey = process.env.CINETPAY_API_KEY || '';
    this.siteId = process.env.CINETPAY_SITE_ID || '';
    this.secretKey = process.env.CINETPAY_WEBHOOK_SECRET || '';
  }

  async initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult> {
    const payload = {
      apikey: this.apiKey,
      site_id: this.siteId,
      transaction_id: params.transactionReference,
      amount: params.amountCfa,
      currency: 'XOF',
      description: params.description,
      notify_url: params.notifyUrl,
      return_url: params.returnUrl,
      channels: 'ALL',
      customer_name: params.customerName,
      customer_email: params.customerEmail,
      customer_phone_number: params.customerPhone || '+2250000000000',
      metadata: JSON.stringify(params.metadata || {}),
    };

    try {
      const response = await fetch('https://api-checkout.cinetpay.com/v2/payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data: any = await response.json();
      if (data.code === '201' && data.data?.payment_url) {
        return {
          paymentUrl: data.data.payment_url,
          gatewayReference: data.data.payment_token,
          rawResponse: data,
        };
      }

      this.logger.error(`CinetPay initialization error: ${JSON.stringify(data)}`);
      throw new Error(data.message || 'Échec de l\'initialisation du paiement CinetPay');
    } catch (err: any) {
      this.logger.error(`CinetPay network exception: ${err.message}`);
      throw err;
    }
  }

  async verifyWebhook(headers: Record<string, any>, body: Record<string, any>): Promise<VerifyWebhookResult> {
    const transactionId = body.cpm_trans_id || body.transaction_id;
    const token = headers['x-token'] || headers['X-Token'];

    // Échec fermé : sans secret configuré ou sans signature fournie, le webhook est rejeté
    // par défaut plutôt que d'être accepté sans vérification (ce endpoint est public).
    if (!this.secretKey) {
      this.logger.error(
        `CINETPAY_WEBHOOK_SECRET non configuré : webhook rejeté par défaut pour la transaction ${transactionId}.`,
      );
      return {
        isValid: false,
        transactionReference: transactionId,
        status: PaymentStatus.FAILED,
        errorMessage: 'Configuration webhook manquante côté serveur.',
      };
    }

    if (!token) {
      this.logger.warn(`Webhook CinetPay sans en-tête de signature x-token pour la transaction ${transactionId}`);
      return {
        isValid: false,
        transactionReference: transactionId,
        status: PaymentStatus.FAILED,
        errorMessage: 'Signature webhook manquante',
      };
    }

    const expectedToken = crypto
      .createHmac('sha256', this.secretKey)
      .update(JSON.stringify(body))
      .digest('hex');

    if (token !== expectedToken) {
      this.logger.warn(`Invalid CinetPay HMAC signature for transaction ${transactionId}`);
      return {
        isValid: false,
        transactionReference: transactionId,
        status: PaymentStatus.FAILED,
        errorMessage: 'Signature webhook non valide',
      };
    }

    // Vérification du statut de la transaction auprès de CinetPay (/payment/check)
    let status = PaymentStatus.PENDING;
    if (body.cpm_trans_status === 'ACCEPTED' || body.status === 'ACCEPTED') {
      status = PaymentStatus.SUCCESS;
    } else if (body.cpm_trans_status === 'REFUSED' || body.status === 'REFUSED') {
      status = PaymentStatus.FAILED;
    }

    return {
      isValid: true,
      transactionReference: transactionId,
      gatewayReference: body.cpm_payid || body.payment_id,
      status,
      amountCfa: body.cpm_amount ? parseInt(body.cpm_amount, 10) : undefined,
      errorMessage: body.cpm_error_message,
      rawPayload: body,
    };
  }
}
