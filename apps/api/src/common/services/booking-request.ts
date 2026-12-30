/**
 * Une réservation est une demande adressée à l'hôte, sans paiement en ligne.
 * Une demande restée sans réponse finit par expirer pour ne pas rester ouverte indéfiniment.
 */
export const DEFAULT_REQUEST_EXPIRY_HOURS = 48;

export const REQUEST_EXPIRED_REASON = "Demande expirée sans réponse de l'hôte";
export const DATES_TAKEN_REASON = 'Dates attribuées à une autre réservation';

export function getRequestExpiryHours(): number {
  const parsed = parseInt(process.env.BOOKING_REQUEST_EXPIRY_HOURS || '', 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_REQUEST_EXPIRY_HOURS;
}

/** Une demande en attente créée avant cette date est considérée comme expirée. */
export function getRequestExpiryCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - getRequestExpiryHours() * 3600 * 1000);
}
