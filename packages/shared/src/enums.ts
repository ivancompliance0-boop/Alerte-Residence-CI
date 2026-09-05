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
  PENDING_PAYMENT = 'pending_payment',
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
  OWNER_STARTER = 'owner_starter',
  OWNER_PRO = 'owner_pro',
  AGENCY_BUSINESS = 'agency_business',
  ENTERPRISE_B2B = 'enterprise_b2b',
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
