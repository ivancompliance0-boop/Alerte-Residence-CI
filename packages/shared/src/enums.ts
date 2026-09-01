export enum UserRole {
  CITIZEN = 'citizen',
  MODERATOR = 'moderator',
  ORG_MEMBER = 'org_member',
  ADMIN = 'admin',
}

export enum ReportStatus {
  SUBMITTED = 'submitted',       // Déposé par le citoyen
  TRIAGING = 'triaging',         // En cours de qualification par la modération
  VALIDATED = 'validated',       // Validé et recevable
  REJECTED = 'rejected',         // Rejeté (hors sujet, abus, incomplet)
  ASSIGNED = 'assigned',         // Affecté à une organisation/syndic/service
  IN_PROGRESS = 'in_progress',   // Travaux ou intervention en cours
  RESOLVED = 'resolved',         // Incident résolu
  CLOSED = 'closed',             // Clôturé définitivement
}

export enum ReportSeverity {
  LOW = 'low',         // Faible : gêne mineure
  MEDIUM = 'medium',   // Moyenne : impact standard
  HIGH = 'high',       // Élevée : urgence avérée
  CRITICAL = 'critical'// Critique : danger immédiat, risque vital ou sécurité majeure
}

export enum SyncStatus {
  LOCAL_DRAFT = 'local_draft',
  PENDING_SYNC = 'pending_sync',
  SYNCING = 'syncing',
  SYNCED = 'synced',
  FAILED = 'failed',
}

export enum CategoryCode {
  EAU_ASSAINISSEMENT = 'eau_assainissement',
  ELECTRICITE_ECLAIRAGE = 'electricite_eclairage',
  VOIRIE_CHAUSSEE = 'voirie_chaussee',
  GESTION_RESIDENCE = 'gestion_residence',
  ORDURES_DECHETS = 'ordures_dechets',
  SECURITE_VOISINAGE = 'securite_voisinage',
  NUISANCES_SONORES = 'nuisances_sonores',
  ESPACES_VERTS = 'espaces_verts',
  TELECOM_FIBRE = 'telecom_fibre',
  AUTRE = 'autre',
}

export enum SubscriptionPlan {
  CITIZEN_PREMIUM = 'citizen_premium',
  SYNDIC_RESIDENCE = 'syndic_residence',
  ORGANIZATION_PRO = 'organization_pro',
  COLLECTIVITY_INSTITUTION = 'collectivity_institution',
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
