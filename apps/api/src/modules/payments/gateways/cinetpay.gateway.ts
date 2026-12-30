import { Injectable, Logger } from '@nestjs/common';
import * as crypto from 'crypto';
import { PaymentGateway, InitiatePaymentParams, InitiatePaymentResult, VerifyWebhookResult } from '../payment-gateway.interface';
import { PaymentStatus } from '@alerte-residence/shared';

const CHECKOUT_URL = 'https://api-checkout.cinetpay.com/v2/payment';
const CHECK_URL = 'https://api-checkout.cinetpay.com/v2/payment/check';

/**
 * Champs de la notification CinetPay qui entrent dans la signature `x-token`, dans cet ordre.
 * La signature est un HMAC SHA-256 de leur concaténation, avec la clé secrète du site.
 */
export const CINETPAY_SIGNED_FIELDS = [
  'cpm_site_id',
  'cpm_trans_id',
  'cpm_trans_date',
  'cpm_amount',
  'cpm_currency',
  'signature',
  'payment_method',
  'cel_phone_num',
  'cpm_phone_prefixe',
  'cpm_language',
  'cpm_version',
  'cpm_payment_config',
  'cpm_page_action',
  'cpm_custom',
  'cpm_designation',
  'cpm_error_message',
] as const;

export function computeCinetPayToken(body: Record<string, any>, secretKey: string): string {
  const signed = CINETPAY_SIGNED_FIELDS.map((field) => (body[field] === undefined || body[field] === null ? '' : String(body[field]))).join('');
  return crypto.createHmac('sha256', secretKey).update(signed).digest('hex');
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  return bufA.length === bufB.length && crypto.timingSafeEqual(bufA, bufB);
}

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
      const response = await fetch(CHECKOUT_URL, {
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

      this.logger.error('Échec de l’initialisation du paiement CinetPay.');
      throw new Error(data.message || 'Échec de l\'initialisation du paiement CinetPay');
    } catch (err: any) {
      this.logger.error(`CinetPay network exception: ${err.message}`);
      throw err;
    }
  }

  /**
   * Notification de paiement. Deux contrôles, tous deux obligatoires :
   *  1. la signature `x-token` prouve que l'appel vient de CinetPay ;
   *  2. l'état réel de la transaction est ensuite demandé à CinetPay — le contenu de la
   *     notification ne suffit jamais à valider un paiement.
   */
  async verifyWebhook(headers: Record<string, any>, body: Record<string, any>): Promise<VerifyWebhookResult> {
    // Seule la référence incluse dans la signature peut déclencher une vérification.
    const transactionId = typeof body?.cpm_trans_id === 'string' ? body.cpm_trans_id : '';
    const token = headers['x-token'] || headers['X-Token'];
    const reject = (errorMessage: string): VerifyWebhookResult => ({
      isValid: false,
      transactionReference: transactionId,
      status: PaymentStatus.FAILED,
      errorMessage,
    });

    // Échec fermé : sans secret configuré ou sans signature fournie, le webhook est rejeté
    // par défaut plutôt que d'être accepté sans vérification (ce endpoint est public).
    if (!this.secretKey) {
      this.logger.error(
        `CINETPAY_WEBHOOK_SECRET non configuré : webhook rejeté par défaut pour la transaction ${transactionId}.`,
      );
      return reject('Configuration webhook manquante côté serveur.');
    }

    if (!token || typeof token !== 'string') {
      this.logger.warn(`Webhook CinetPay sans en-tête de signature x-token pour la transaction ${transactionId}`);
      return reject('Signature webhook manquante');
    }

    if (!transactionId.trim()) {
      return reject('Référence de transaction manquante');
    }

    if (!safeEqual(token, computeCinetPayToken(body, this.secretKey))) {
      this.logger.warn(`Invalid CinetPay HMAC signature for transaction ${transactionId}`);
      return reject('Signature webhook non valide');
    }

    if (
      !this.siteId ||
      !['string', 'number'].includes(typeof body.cpm_site_id) ||
      String(body.cpm_site_id) !== this.siteId
    ) {
      this.logger.warn(`Webhook CinetPay pour un autre site (${body.cpm_site_id}) : transaction ${transactionId} ignorée.`);
      return reject('Identifiant de site inattendu');
    }

    const checked = await this.checkTransaction(transactionId);
    if (checked) return checked;

    // CinetPay injoignable : la notification est authentique mais l'état reste à confirmer.
    // Le paiement demeure « en attente » et sera revérifié à la prochaine consultation.
    return {
      isValid: true,
      transactionReference: transactionId,
      status: PaymentStatus.PENDING,
      rawPayload: body,
    };
  }

  /** Demande à CinetPay l'état d'une transaction (source de vérité). */
  async checkTransaction(transactionReference: string): Promise<VerifyWebhookResult | null> {
    if (!this.apiKey || !this.siteId) return null;

    let data: any;
    try {
      const response = await fetch(CHECK_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ apikey: this.apiKey, site_id: this.siteId, transaction_id: transactionReference }),
        signal: AbortSignal.timeout(15_000),
      });
      if (!response.ok) return null;
      data = await response.json();
    } catch (err: any) {
      this.logger.warn(`Vérification CinetPay impossible pour ${transactionReference} : ${err.message}`);
      return null;
    }

    const result = data?.data;
    if (!result || typeof result.status !== 'string') return null;
    if (result.transaction_id !== undefined && result.transaction_id !== transactionReference) return null;
    if (result.currency !== undefined && result.currency !== 'XOF') return null;

    // CinetPay peut renvoyer des francs entiers sous la forme « 25000.00 ».
    const raw = result.amount;
    const amount = typeof raw === 'number' || (typeof raw === 'string' && /^\d+(?:\.0+)?$/.test(raw))
      ? Number(raw)
      : NaN;
    const amountCfa = Number.isSafeInteger(amount) && amount > 0 ? amount : undefined;
    const gatewayStatus = result.status.toUpperCase();
    let status = PaymentStatus.PENDING;
    if (data?.code === '00' && gatewayStatus === 'ACCEPTED') {
      if (amountCfa === undefined) return null;
      status = PaymentStatus.SUCCESS;
    } else if (['REFUSED', 'CANCELED', 'CANCELLED'].includes(gatewayStatus)) {
      status = PaymentStatus.FAILED;
    }

    return {
      isValid: true,
      transactionReference,
      gatewayReference: data?.data?.operator_id || undefined,
      status,
      amountCfa,
      errorMessage: status === PaymentStatus.FAILED ? data?.message || 'Paiement refusé' : undefined,
      rawPayload: data,
    };
  }
}
