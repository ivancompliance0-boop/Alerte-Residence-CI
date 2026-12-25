import { SubscriptionPlan, UserRole } from '@alerte-residence/shared';

export const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  [SubscriptionPlan.PRO_BASIC_2]: 'Offre Pro',
  [SubscriptionPlan.PRO_ARGENT]: 'Pro Argent',
  [SubscriptionPlan.PRO_GOLDEN]: 'Pro Golden',
};

export const ROLE_LABELS: Partial<Record<UserRole, string>> = {
  [UserRole.TRAVELER]: 'Voyageur',
  [UserRole.OWNER]: 'Propriétaire',
  [UserRole.AGENCY_STAFF]: 'Agence',
};

export function planLabel(plan: SubscriptionPlan | null | undefined): string {
  return plan ? PLAN_LABELS[plan] : 'Offre départ (gratuite)';
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatCfa(amount: number): string {
  return `${amount.toLocaleString('fr-FR')} FCFA`;
}
