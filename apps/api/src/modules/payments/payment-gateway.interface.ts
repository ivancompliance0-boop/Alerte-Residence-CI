import { PaymentMethod, PaymentStatus } from '@alerte-residence/shared';

export interface InitiatePaymentParams {
  transactionReference: string;
  amountCfa: number;
  description: string;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  paymentMethod: PaymentMethod;
  returnUrl: string;
  notifyUrl: string;
  metadata?: Record<string, any>;
}

export interface InitiatePaymentResult {
  paymentUrl: string;
  gatewayReference?: string;
  rawResponse?: Record<string, any>;
}

export interface VerifyWebhookResult {
  isValid: boolean;
  transactionReference: string;
  gatewayReference?: string;
  status: PaymentStatus;
  amountCfa?: number;
  errorMessage?: string;
  rawPayload?: Record<string, any>;
}

export interface PaymentGateway {
  initiatePayment(params: InitiatePaymentParams): Promise<InitiatePaymentResult>;
  verifyWebhook(headers: Record<string, any>, body: Record<string, any>): Promise<VerifyWebhookResult>;
  /**
   * Interroge la passerelle sur l'état d'une transaction (filet de sécurité quand la notification
   * tarde ou se perd). Renvoie null si la passerelle ne sait pas répondre.
   */
  checkTransaction?(transactionReference: string): Promise<VerifyWebhookResult | null>;
}
