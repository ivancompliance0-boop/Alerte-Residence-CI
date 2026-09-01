import { describe, it, expect } from 'vitest';
import {
  ReportStatus,
  UserRole,
  isValidStatusTransition,
  CreateReportSchema,
  CategoryCode,
  ReportSeverity,
} from '@alerte-residence/shared';

describe('API Core Logic Unit Tests', () => {
  it('enforces valid moderation status progression', () => {
    // submitted -> triaging (moderator)
    expect(isValidStatusTransition(ReportStatus.SUBMITTED, ReportStatus.TRIAGING, UserRole.MODERATOR).valid).toBe(true);

    // triaging -> validated (moderator)
    expect(isValidStatusTransition(ReportStatus.TRIAGING, ReportStatus.VALIDATED, UserRole.MODERATOR).valid).toBe(true);

    // validated -> assigned (org_member/moderator)
    expect(isValidStatusTransition(ReportStatus.VALIDATED, ReportStatus.ASSIGNED, UserRole.MODERATOR).valid).toBe(true);

    // assigned -> in_progress (org_member)
    expect(isValidStatusTransition(ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS, UserRole.ORG_MEMBER).valid).toBe(true);

    // in_progress -> resolved (org_member)
    expect(isValidStatusTransition(ReportStatus.IN_PROGRESS, ReportStatus.RESOLVED, UserRole.ORG_MEMBER).valid).toBe(true);

    // resolved -> closed (citizen)
    expect(isValidStatusTransition(ReportStatus.RESOLVED, ReportStatus.CLOSED, UserRole.CITIZEN).valid).toBe(true);
  });

  it('rejects illegal status jumps', () => {
    // Direct submitted -> resolved is strictly forbidden
    const check = isValidStatusTransition(ReportStatus.SUBMITTED, ReportStatus.RESOLVED, UserRole.CITIZEN);
    expect(check.valid).toBe(false);
  });

  it('validates report creation DTO with Abidjan coordinates', () => {
    const validDto = {
      title: 'Panne éclairage public',
      description: 'Trois lampadaires éteints consécutivement le long de la voie principale.',
      category: CategoryCode.ELECTRICITE_ECLAIRAGE,
      severity: ReportSeverity.HIGH,
      commune: 'Cocody',
      residenceName: 'Résidence Riviera 3',
      location: {
        latitude: 5.3599,
        longitude: -3.9870,
      },
      attachments: [],
    };

    const parsed = CreateReportSchema.safeParse(validDto);
    expect(parsed.success).toBe(true);
  });
});
