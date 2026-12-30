import { BookingStatus, UserRole } from './enums';

/**
 * Matrice des transitions permises du cycle de vie d'une réservation.
 * Une réservation est une demande : l'hôte l'accepte (confirmed) ou la refuse (rejected),
 * le voyageur peut l'annuler. Le séjour se règle directement entre le voyageur et l'hôte.
 */
export const ALLOWED_BOOKING_TRANSITIONS: Record<BookingStatus, BookingStatus[]> = {
  [BookingStatus.PENDING]: [BookingStatus.CONFIRMED, BookingStatus.REJECTED, BookingStatus.CANCELLED],
  [BookingStatus.CONFIRMED]: [BookingStatus.COMPLETED, BookingStatus.CANCELLED],
  [BookingStatus.COMPLETED]: [], // État terminal
  [BookingStatus.CANCELLED]: [], // État terminal
  [BookingStatus.REJECTED]: [], // État terminal
};

/**
 * Matrice des permissions par rôle pour effectuer une transition
 */
export const BOOKING_TRANSITION_PERMISSIONS: Record<BookingStatus, UserRole[]> = {
  [BookingStatus.PENDING]: [UserRole.TRAVELER, UserRole.ADMIN],
  [BookingStatus.CONFIRMED]: [UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN],
  [BookingStatus.COMPLETED]: [UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN],
  [BookingStatus.CANCELLED]: [UserRole.TRAVELER, UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN],
  [BookingStatus.REJECTED]: [UserRole.OWNER, UserRole.AGENCY_STAFF, UserRole.ADMIN],
};

/**
 * Valide si une transition de statut de réservation est autorisée
 */
export function isValidBookingStatusTransition(
  fromStatus: BookingStatus,
  toStatus: BookingStatus,
  userRole?: UserRole,
): { valid: boolean; reason?: string } {
  const allowed = ALLOWED_BOOKING_TRANSITIONS[fromStatus];
  if (!allowed || !allowed.includes(toStatus)) {
    return {
      valid: false,
      reason: `Transition non autorisée de "${fromStatus}" vers "${toStatus}". Transitions possibles : ${allowed?.join(', ') || 'aucune'}.`,
    };
  }

  if (userRole) {
    const authorizedRoles = BOOKING_TRANSITION_PERMISSIONS[toStatus];
    if (!authorizedRoles || !authorizedRoles.includes(userRole)) {
      return {
        valid: false,
        reason: `Le rôle "${userRole}" n'a pas les droits nécessaires pour passer une réservation au statut "${toStatus}".`,
      };
    }
  }

  return { valid: true };
}

/**
 * Libellés en français pour chaque statut de réservation
 */
export const BOOKING_STATUS_LABELS: Record<BookingStatus, string> = {
  [BookingStatus.PENDING]: 'En attente de réponse',
  [BookingStatus.CONFIRMED]: 'Confirmée',
  [BookingStatus.COMPLETED]: 'Séjour terminé',
  [BookingStatus.CANCELLED]: 'Annulée',
  [BookingStatus.REJECTED]: 'Refusée',
};

/**
 * Couleurs thématiques pour chaque statut de réservation
 */
export const BOOKING_STATUS_COLORS: Record<BookingStatus, { bg: string; text: string; border: string }> = {
  [BookingStatus.PENDING]: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
  [BookingStatus.CONFIRMED]: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
  [BookingStatus.COMPLETED]: { bg: 'bg-slate-50 dark:bg-slate-900/60', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-200 dark:border-slate-800' },
  [BookingStatus.CANCELLED]: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
  [BookingStatus.REJECTED]: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
};
