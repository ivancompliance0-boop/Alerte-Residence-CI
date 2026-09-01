import { UserRole, ReportStatus, ReportSeverity, SyncStatus, CategoryCode, SubscriptionPlan, SubscriptionStatus, PaymentMethod, PaymentStatus } from './enums';

export interface GeoLocation {
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  commune?: string;
  neighborhood?: string;
}

export interface AttachmentInfo {
  id?: string;
  url: string;
  thumbnailUrl?: string;
  filename: string;
  mimeType: string;
  sizeBytes: number;
}

export interface ReportItem {
  id: string;
  clientId?: string;
  title: string;
  description: string;
  category: CategoryCode | string;
  severity: ReportSeverity;
  status: ReportStatus;
  location: GeoLocation;
  addressDetails?: string;
  commune?: string;
  residenceName?: string;
  attachments: AttachmentInfo[];
  userId?: string;
  organizationId?: string;
  assignedToUserId?: string;
  suspectedDuplicate?: boolean;
  duplicateOfReportId?: string;
  rejectionReason?: string;
  resolutionNotes?: string;
  syncStatus?: SyncStatus;
  submittedAt: string;
  updatedAt: string;
  resolvedAt?: string;
  closedAt?: string;
  slaDeadline?: string;
  slaEscalated?: boolean;
  slaEscalationLevel?: number;
}

export interface UserProfile {
  id: string;
  email: string;
  fullName: string;
  phone?: string;
  role: UserRole;
  commune?: string;
  residenceName?: string;
  organizationId?: string;
  premiumUntil?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OrganizationInfo {
  id: string;
  name: string;
  sector: string;
  type: 'syndic' | 'public_utility' | 'municipality' | 'private_service';
  commune?: string;
  contactEmail: string;
  contactPhone?: string;
  entitledUntil?: string | null;
  subscriptionPlan?: SubscriptionPlan;
}

export interface StatusHistoryEntry {
  id: string;
  reportId: string;
  fromStatus?: ReportStatus;
  toStatus: ReportStatus;
  actorId?: string;
  actorName?: string;
  actorRole?: UserRole;
  comment?: string;
  createdAt: string;
}

export interface DashboardSummary {
  totalReports: number;
  pendingReports: number;
  inProgressReports: number;
  resolvedReports: number;
  rejectedReports: number;
  averageResolutionTimeHours: number;
  slaComplianceRate: number;
  byCategory: Record<string, number>;
  bySeverity: Record<string, number>;
  byCommune: Record<string, number>;
  recentTrends: {
    date: string;
    submitted: number;
    resolved: number;
  }[];
}
