import {
  BookingStatus,
  BoostTier,
  PaymentMethod,
  PaymentStatus,
  PropertyType,
  SubscriptionPlan,
  UserRole,
} from '@alerte-residence/shared';
import { API_BASE_URL } from './api';

export type Tone = 'green' | 'amber' | 'red' | 'slate' | 'blue';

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

export const PROPERTY_TYPE_LABELS: Record<PropertyType, string> = {
  [PropertyType.STUDIO]: 'Studio',
  [PropertyType.APPARTEMENT]: 'Appartement',
  [PropertyType.VILLA]: 'Villa',
  [PropertyType.CHAMBRE_MEUBLEE]: 'Chambre meublée',
};

export const BOOKING_STATUS: Record<BookingStatus, { label: string; tone: Tone }> = {
  [BookingStatus.PENDING]: { label: 'En attente', tone: 'amber' },
  [BookingStatus.CONFIRMED]: { label: 'Confirmée', tone: 'green' },
  [BookingStatus.COMPLETED]: { label: 'Terminée', tone: 'blue' },
  [BookingStatus.CANCELLED]: { label: 'Annulée', tone: 'slate' },
  [BookingStatus.REJECTED]: { label: 'Refusée', tone: 'red' },
};

export const PAYMENT_STATUS: Record<PaymentStatus, { label: string; tone: Tone }> = {
  [PaymentStatus.SUCCESS]: { label: 'Encaissé', tone: 'green' },
  [PaymentStatus.PENDING]: { label: 'En attente', tone: 'amber' },
  [PaymentStatus.FAILED]: { label: 'Échoué', tone: 'red' },
  [PaymentStatus.CANCELLED]: { label: 'Annulé', tone: 'slate' },
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  [PaymentMethod.WAVE]: 'Wave',
  [PaymentMethod.ORANGE_MONEY]: 'Orange Money',
  [PaymentMethod.MTN_MOMO]: 'MTN MoMo',
  [PaymentMethod.MOOV_MONEY]: 'Moov Money',
  [PaymentMethod.CARD]: 'Carte bancaire',
  [PaymentMethod.MOCK]: 'Paiement de test',
};

export const BOOST_LABELS: Record<BoostTier, string> = {
  [BoostTier.BOOSTER]: 'Mise en avant',
  [BoostTier.BOOSTER_PRO]: 'Mise en avant Pro',
};

export function planLabel(plan: SubscriptionPlan | null | undefined): string {
  return plan ? PLAN_LABELS[plan] : 'Gratuite';
}

export function formatDate(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(value: string | Date | null | undefined): string {
  if (!value) return '—';
  return new Date(value).toLocaleString('fr-FR', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
}

/** « 12 – 15 janv. » : dates de séjour (chaînes AAAA-MM-JJ, sans décalage horaire). */
export function formatStay(checkIn: string, checkOut: string): string {
  const day = (iso: string) => new Date(`${iso.slice(0, 10)}T12:00:00`);
  const a = day(checkIn);
  const b = day(checkOut);
  const sameMonth = a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear();
  const end = b.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  const start = a.toLocaleDateString('fr-FR', sameMonth ? { day: 'numeric' } : { day: 'numeric', month: 'short' });
  return `${start} – ${end}`;
}

export function formatCfa(amount: number): string {
  return `${amount.toLocaleString('fr-FR')} FCFA`;
}

export function initials(name: string | null | undefined): string {
  const parts = (name || '?').replace(/\(.*?\)/g, '').trim().split(/\s+/).filter(Boolean);
  return ((parts[0]?.[0] ?? '?') + (parts.length > 1 ? parts[parts.length - 1][0] : '')).toUpperCase();
}

/** Les photos envoyées sur le serveur ont une adresse relative ; les autres sont déjà complètes. */
export function mediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  return /^https?:\/\//.test(url) ? url : `${API_BASE_URL}${url.startsWith('/') ? '' : '/'}${url}`;
}

/** Adresse du site public, pour ouvrir une annonce telle que les voyageurs la voient (facultatif). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || '').replace(/\/$/, '');
