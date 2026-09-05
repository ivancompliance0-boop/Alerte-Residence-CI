import { UserRole, PropertyType, PropertyStatus, BookingStatus, SyncStatus, SubscriptionPlan } from './enums';

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  commune?: string;
  neighborhood?: string;
}

export interface PhotoInfo {
  id?: string;
  url: string;
  thumbnailUrl?: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface PropertyItem {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  type: PropertyType;
  status: PropertyStatus;
  location: GeoLocation;
  addressDetails?: string;
  commune: string;
  bedrooms: number;
  bathrooms: number;
  maxGuests: number;
  amenities: string[];
  pricePerNightCfa: number;
  cleaningFeeCfa: number;
  minStayNights: number;
  trustScore: number;
  photos: PhotoInfo[];
  organizationId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BookingItem {
  id: string;
  clientId?: string;
  propertyId: string;
  property?: {
    id: string;
    title: string;
    commune: string;
    coverPhotoUrl?: string;
  };
  guestUserId: string;
  checkInDate: string;
  checkOutDate: string;
  guestsCount: number;
  nightsCount: number;
  pricePerNightSnapshot: number;
  cleaningFeeSnapshot: number;
  totalAmountCfa: number;
  status: BookingStatus;
  cancellationReason?: string;
  syncStatus?: SyncStatus;
  createdAt: string;
  updatedAt: string;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  commune?: string;
  organizationId?: string;
  premiumUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationInfo {
  id: string;
  name: string;
  sector: string;
  type: 'agency' | 'individual_owner';
  commune?: string;
  contactEmail: string;
  contactPhone?: string;
  entitledUntil?: string | null;
  subscriptionPlan?: SubscriptionPlan;
}

export interface DashboardSummary {
  totalProperties: number;
  publishedProperties: number;
  totalBookings: number;
  confirmedBookings: number;
  completedBookings: number;
  cancelledBookings: number;
  totalRevenueCfa: number;
  occupancyRate: number;
  byCommune: Record<string, number>;
  recentTrends: {
    date: string;
    bookings: number;
    revenueCfa: number;
  }[];
}
