export enum UserRole {
  TRAVELER = 'traveler',
  OWNER = 'owner',
  AGENCY_STAFF = 'agency_staff',
  ADMIN = 'admin',
}

export enum PropertyType {
  STUDIO = 'studio',
  APPARTEMENT = 'appartement',
  VILLA = 'villa',
  CHAMBRE_MEUBLEE = 'chambre_meublee',
}

export enum PropertyStatus {
  DRAFT = 'draft',
  PUBLISHED = 'published',
  SUSPENDED = 'suspended',
}

export enum BookingStatus {
  /** Demande de réservation envoyée par le voyageur, en attente de la réponse de l'hôte. */
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CANCELLED = 'cancelled',
  COMPLETED = 'completed',
  REJECTED = 'rejected',
}

export enum SyncStatus {
  LOCAL_DRAFT = 'local_draft',
  PENDING_SYNC = 'pending_sync',
  SYNCING = 'syncing',
  SYNCED = 'synced',
  FAILED = 'failed',
}

export enum SubscriptionPlan {
  PRO_BASIC_2 = 'pro_basic_2',
  PRO_ARGENT = 'pro_argent',
  PRO_GOLDEN = 'pro_golden',
}

/** Nombre d'annonces publiables simultanément sans abonnement actif (Offre départ gratuite). */
export const FREE_LISTING_LIMIT = 3;

/** Plafond d'annonces publiables selon la formule Pro active. */
export const PLAN_LISTING_LIMITS: Record<SubscriptionPlan, number> = {
  [SubscriptionPlan.PRO_BASIC_2]: 5,
  [SubscriptionPlan.PRO_ARGENT]: 15,
  [SubscriptionPlan.PRO_GOLDEN]: 30,
};

/** Formule minimale requise pour débloquer le chat intégré. */
export const CHAT_MIN_PLAN = SubscriptionPlan.PRO_ARGENT;

/** Formule minimale requise pour la gestion d'équipe interne (agence). */
export const AGENCY_TEAM_MIN_PLAN = SubscriptionPlan.PRO_ARGENT;

/** Formule requise pour le rapport de suivi automatisé. */
export const TRACKING_REPORT_PLAN = SubscriptionPlan.PRO_GOLDEN;

/** Ordre croissant des formules, utilisé pour les comparaisons "plan >= X". */
export const SUBSCRIPTION_PLAN_ORDER: SubscriptionPlan[] = [
  SubscriptionPlan.PRO_BASIC_2,
  SubscriptionPlan.PRO_ARGENT,
  SubscriptionPlan.PRO_GOLDEN,
];

export function isPlanAtLeast(plan: SubscriptionPlan | undefined | null, minPlan: SubscriptionPlan): boolean {
  if (!plan) return false;
  return SUBSCRIPTION_PLAN_ORDER.indexOf(plan) >= SUBSCRIPTION_PLAN_ORDER.indexOf(minPlan);
}

export enum AgencyRole {
  MANAGER = 'manager',
  STAFF = 'staff',
}

export enum SubscriptionStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  EXPIRED = 'expired',
  CANCELLED = 'cancelled',
}

export enum PaymentMethod {
  WAVE = 'wave',
  ORANGE_MONEY = 'orange_money',
  MTN_MOMO = 'mtn_momo',
  MOOV_MONEY = 'moov_money',
  CARD = 'card',
  MOCK = 'mock',
}

export enum PaymentStatus {
  PENDING = 'pending',
  SUCCESS = 'success',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
}

export enum BoostTier {
  BOOSTER = 'booster',
  BOOSTER_PRO = 'booster_pro',
}

export enum BoostStatus {
  PENDING = 'pending',
  ACTIVE = 'active',
  EXPIRED = 'expired',
}

/** Tarif et durée de mise en avant de chaque formule de boost. */
export const BOOST_PRICING: Record<BoostTier, { priceCfa: number; durationDays: number; label: string }> = {
  [BoostTier.BOOSTER]: { priceCfa: 5000, durationDays: 5, label: 'Booster' },
  [BoostTier.BOOSTER_PRO]: { priceCfa: 10000, durationDays: 15, label: 'Booster Pro' },
};

export enum RatingStatus {
  PENDING = 'pending',
  APPROVED = 'approved',
  REJECTED = 'rejected',
}
