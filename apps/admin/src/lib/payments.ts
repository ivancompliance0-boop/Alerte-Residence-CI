import { BoostTier, PaymentMethod, PaymentStatus, SubscriptionPlan } from '@alerte-residence/shared';
import { BOOST_LABELS, PLAN_LABELS } from './format';

export interface PaymentRow {
  id: string;
  reference: string;
  kind: 'subscription' | 'boost' | 'other';
  plan: SubscriptionPlan | null;
  durationMonths: number | null;
  boostTier: BoostTier | null;
  propertyTitle: string | null;
  payerName: string | null;
  payerEmail: string | null;
  amountCfa: number;
  method: PaymentMethod;
  phone: string | null;
  status: PaymentStatus;
  errorMessage: string | null;
  createdAt: string;
  updatedAt: string;
}

/** Ce qui a été acheté : « Pro Argent · 6 mois », « Mise en avant »… */
export function paymentLabel(p: Pick<PaymentRow, 'kind' | 'plan' | 'durationMonths' | 'boostTier'>): string {
  if (p.kind === 'subscription' && p.plan) return `${PLAN_LABELS[p.plan]}${p.durationMonths ? ` · ${p.durationMonths} mois` : ''}`;
  if (p.kind === 'boost' && p.boostTier) return BOOST_LABELS[p.boostTier];
  return 'Paiement';
}
