import { PaymentMethod } from '@alerte-residence/shared';

/** Moyens de paiement proposés en Côte d'Ivoire, avec la couleur qui aide à les reconnaître. */
export const PAYMENT_METHODS: { id: PaymentMethod; label: string; short: string; color: string; mobileMoney: boolean }[] = [
  { id: PaymentMethod.WAVE, label: 'Wave', short: 'W', color: '#1DC8FF', mobileMoney: true },
  { id: PaymentMethod.ORANGE_MONEY, label: 'Orange Money', short: 'OM', color: '#FF7900', mobileMoney: true },
  { id: PaymentMethod.MTN_MOMO, label: 'MTN MoMo', short: 'MTN', color: '#FFCB05', mobileMoney: true },
  { id: PaymentMethod.MOOV_MONEY, label: 'Moov Money', short: 'MV', color: '#0066B3', mobileMoney: true },
  { id: PaymentMethod.CARD, label: 'Carte bancaire', short: 'CB', color: '#334155', mobileMoney: false },
];

export function paymentMethodLabel(method: string): string {
  return PAYMENT_METHODS.find((m) => m.id === method)?.label || 'Paiement';
}

export type PaymentState = 'pending' | 'success' | 'failed' | 'cancelled';

export interface PaymentSummary {
  transactionReference: string;
  status: PaymentState;
  amountCfa: number;
  paymentMethod: string;
  kind: 'subscription' | 'boost' | 'other';
  label: string;
  plan: string | null;
  validUntil: string | null;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

export const PAYMENT_STATUS: Record<PaymentState, { label: string; tone: string; dot: string }> = {
  pending: { label: 'En attente', tone: 'bg-ivory-50 text-ivory-900 border-ivory-200', dot: 'bg-ivory-500' },
  success: { label: 'Payé', tone: 'bg-brand-50 text-brand-800 border-brand-100', dot: 'bg-brand-500' },
  failed: { label: 'Échoué', tone: 'bg-coast-50 text-coast-800 border-coast-200', dot: 'bg-coast-500' },
  cancelled: { label: 'Annulé', tone: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-400' },
};

/** Numéro ivoirien à 10 chiffres, avec ou sans indicatif (+225 / 00225). */
export function isValidIvorianNumber(value: string): boolean {
  return /^(\+225|00225)?[0-9]{10}$/.test(value.replace(/[\s.-]/g, ''));
}

export function normalizePhone(value: string): string {
  return value.replace(/[\s.-]/g, '');
}
