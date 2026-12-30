import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatCfa(amount: number): string {
  const formattedNumber = new Intl.NumberFormat('fr-FR', {
    maximumFractionDigits: 0,
  }).format(amount);
  return `${formattedNumber} FCFA`;
}

export function formatDateOnlyFr(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr.length <= 10 ? `${dateStr}T12:00:00` : dateStr);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(d);
  } catch (e) {
    return dateStr;
  }
}

export function formatDateFr(dateStr?: string | null): string {
  if (!dateStr) return '—';
  try {
    const d = new Date(dateStr);
    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(d);
  } catch (e) {
    return dateStr;
  }
}

/** Garde la destination de connexion sur le site, même après normalisation par le navigateur. */
export function safeRedirect(target?: string | null): string {
  if (!target?.startsWith('/') || target.startsWith('//') || target.includes('\\')) return '/';
  if (Array.from(target).some((c) => c.charCodeAt(0) < 32)) return '/';
  return target;
}
