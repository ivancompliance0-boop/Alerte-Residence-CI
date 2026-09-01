import { ReportStatus, UserRole } from './enums';

/**
 * Matrice des transitions permises du cycle de vie d'un signalement
 */
export const ALLOWED_STATUS_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  [ReportStatus.SUBMITTED]: [ReportStatus.TRIAGING, ReportStatus.REJECTED],
  [ReportStatus.TRIAGING]: [ReportStatus.VALIDATED, ReportStatus.REJECTED],
  [ReportStatus.VALIDATED]: [ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS, ReportStatus.REJECTED],
  [ReportStatus.ASSIGNED]: [ReportStatus.IN_PROGRESS, ReportStatus.RESOLVED, ReportStatus.VALIDATED],
  [ReportStatus.IN_PROGRESS]: [ReportStatus.RESOLVED, ReportStatus.ASSIGNED],
  [ReportStatus.RESOLVED]: [ReportStatus.CLOSED, ReportStatus.IN_PROGRESS], // Possibilité de réouverture si non satisfait
  [ReportStatus.REJECTED]: [ReportStatus.TRIAGING], // Possibilité de requalification en appel
  [ReportStatus.CLOSED]: [], // État terminal
};

/**
 * Matrice des permissions par rôle pour effectuer une transition
 */
export const STATUS_TRANSITION_PERMISSIONS: Record<ReportStatus, UserRole[]> = {
  [ReportStatus.SUBMITTED]: [UserRole.CITIZEN, UserRole.ADMIN],
  [ReportStatus.TRIAGING]: [UserRole.MODERATOR, UserRole.ADMIN],
  [ReportStatus.VALIDATED]: [UserRole.MODERATOR, UserRole.ADMIN],
  [ReportStatus.REJECTED]: [UserRole.MODERATOR, UserRole.ADMIN],
  [ReportStatus.ASSIGNED]: [UserRole.MODERATOR, UserRole.ADMIN, UserRole.ORG_MEMBER],
  [ReportStatus.IN_PROGRESS]: [UserRole.ORG_MEMBER, UserRole.MODERATOR, UserRole.ADMIN],
  [ReportStatus.RESOLVED]: [UserRole.ORG_MEMBER, UserRole.MODERATOR, UserRole.ADMIN],
  [ReportStatus.CLOSED]: [UserRole.CITIZEN, UserRole.MODERATOR, UserRole.ADMIN],
};

/**
 * Valide si une transition de statut est autorisée
 */
export function isValidStatusTransition(
  fromStatus: ReportStatus,
  toStatus: ReportStatus,
  userRole?: UserRole,
): { valid: boolean; reason?: string } {
  const allowed = ALLOWED_STATUS_TRANSITIONS[fromStatus];
  if (!allowed || !allowed.includes(toStatus)) {
    return {
      valid: false,
      reason: `Transition non autorisée de "${fromStatus}" vers "${toStatus}". Transitions possibles : ${allowed?.join(', ') || 'aucune'}.`,
    };
  }

  if (userRole) {
    const authorizedRoles = STATUS_TRANSITION_PERMISSIONS[toStatus];
    if (!authorizedRoles || !authorizedRoles.includes(userRole)) {
      return {
        valid: false,
        reason: `Le rôle "${userRole}" n'a pas les droits nécessaires pour passer un signalement au statut "${toStatus}".`,
      };
    }
  }

  return { valid: true };
}

/**
 * Libellés en français pour chaque statut
 */
export const REPORT_STATUS_LABELS: Record<ReportStatus, string> = {
  [ReportStatus.SUBMITTED]: 'Déposé',
  [ReportStatus.TRIAGING]: 'En cours de tri',
  [ReportStatus.VALIDATED]: 'Validé',
  [ReportStatus.REJECTED]: 'Rejeté',
  [ReportStatus.ASSIGNED]: 'Affecté',
  [ReportStatus.IN_PROGRESS]: 'En cours de traitement',
  [ReportStatus.RESOLVED]: 'Résolu',
  [ReportStatus.CLOSED]: 'Clôturé',
};

/**
 * Couleurs thématiques pour chaque statut
 */
export const REPORT_STATUS_COLORS: Record<ReportStatus, { bg: string; text: string; border: string }> = {
  [ReportStatus.SUBMITTED]: { bg: 'bg-blue-50 dark:bg-blue-950/40', text: 'text-blue-700 dark:text-blue-300', border: 'border-blue-200 dark:border-blue-800' },
  [ReportStatus.TRIAGING]: { bg: 'bg-amber-50 dark:bg-amber-950/40', text: 'text-amber-700 dark:text-amber-300', border: 'border-amber-200 dark:border-amber-800' },
  [ReportStatus.VALIDATED]: { bg: 'bg-emerald-50 dark:bg-emerald-950/40', text: 'text-emerald-700 dark:text-emerald-300', border: 'border-emerald-200 dark:border-emerald-800' },
  [ReportStatus.REJECTED]: { bg: 'bg-rose-50 dark:bg-rose-950/40', text: 'text-rose-700 dark:text-rose-300', border: 'border-rose-200 dark:border-rose-800' },
  [ReportStatus.ASSIGNED]: { bg: 'bg-purple-50 dark:bg-purple-950/40', text: 'text-purple-700 dark:text-purple-300', border: 'border-purple-200 dark:border-purple-800' },
  [ReportStatus.IN_PROGRESS]: { bg: 'bg-cyan-50 dark:bg-cyan-950/40', text: 'text-cyan-700 dark:text-cyan-300', border: 'border-cyan-200 dark:border-cyan-800' },
  [ReportStatus.RESOLVED]: { bg: 'bg-green-50 dark:bg-green-950/40', text: 'text-green-700 dark:text-green-300', border: 'border-green-200 dark:border-green-800' },
  [ReportStatus.CLOSED]: { bg: 'bg-slate-50 dark:bg-slate-900/60', text: 'text-slate-700 dark:text-slate-300', border: 'border-slate-200 dark:border-slate-800' },
};
