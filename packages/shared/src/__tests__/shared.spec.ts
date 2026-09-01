import { describe, it, expect } from 'vitest';
import {
  ReportStatus,
  UserRole,
  isValidStatusTransition,
  isWithinIvoryCoast,
  calculateHaversineDistanceMeters,
  findNearestCommune,
  CreateReportSchema,
  CategoryCode,
} from '../index';

describe('Shared Package Logic', () => {
  describe('State Machine', () => {
    it('allows valid transitions according to workflow rules', () => {
      const res1 = isValidStatusTransition(ReportStatus.SUBMITTED, ReportStatus.TRIAGING, UserRole.MODERATOR);
      expect(res1.valid).toBe(true);

      const res2 = isValidStatusTransition(ReportStatus.TRIAGING, ReportStatus.VALIDATED, UserRole.MODERATOR);
      expect(res2.valid).toBe(true);

      const res3 = isValidStatusTransition(ReportStatus.VALIDATED, ReportStatus.IN_PROGRESS, UserRole.ORG_MEMBER);
      expect(res3.valid).toBe(true);
    });

    it('rejects invalid transitions or unauthorized roles', () => {
      const invalidTransition = isValidStatusTransition(ReportStatus.SUBMITTED, ReportStatus.RESOLVED, UserRole.CITIZEN);
      expect(invalidTransition.valid).toBe(false);

      const unauthorized = isValidStatusTransition(ReportStatus.SUBMITTED, ReportStatus.TRIAGING, UserRole.CITIZEN);
      expect(unauthorized.valid).toBe(false);
    });
  });

  describe('Geo Utilities', () => {
    it('accurately identifies points in Côte d\'Ivoire', () => {
      expect(isWithinIvoryCoast(5.3484, -4.0270)).toBe(true); // Abidjan
      expect(isWithinIvoryCoast(48.8566, 2.3522)).toBe(false); // Paris
    });

    it('calculates distance between points correctly', () => {
      // Distance Plateau to Cocody is ~5-6 km
      const distance = calculateHaversineDistanceMeters(
        { latitude: 5.3255, longitude: -4.0197 },
        { latitude: 5.3599, longitude: -3.9870 }
      );
      expect(distance).toBeGreaterThan(4000);
      expect(distance).toBeLessThan(7000);
    });

    it('finds nearest commune for coordinates', () => {
      const commune = findNearestCommune(5.3599, -3.9870);
      expect(commune).toBe('Cocody');
    });
  });

  describe('Zod Validation Schemas', () => {
    it('validates a valid report input', () => {
      const validData = {
        title: 'Fuite d\'eau majeure',
        description: 'Tuyau principal cassé devant la résidence Les Jardins de Cocody.',
        category: CategoryCode.EAU_ASSAINISSEMENT,
        commune: 'Cocody',
        location: {
          latitude: 5.3599,
          longitude: -3.9870,
        },
        attachments: [],
      };

      const result = CreateReportSchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects an invalid report with out-of-bounds coordinates', () => {
      const invalidData = {
        title: 'Test',
        description: 'Description trop courte',
        category: CategoryCode.AUTRE,
        commune: 'Paris',
        location: {
          latitude: 48.8566,
          longitude: 2.3522,
        },
      };

      const result = CreateReportSchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });
  });
});
