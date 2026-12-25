import { describe, it, expect } from 'vitest';
import { RegisterSchema, UserRole } from '../index';

const base = {
  email: 'test@example.ci',
  password: 'MotDePasse2026!',
  fullName: 'Test Utilisateur',
};

describe('RegisterSchema — rôles', () => {
  it('refuse l\'auto-inscription en administrateur', () => {
    const res = RegisterSchema.safeParse({ ...base, role: UserRole.ADMIN });
    expect(res.success).toBe(false);
  });

  it('accepte voyageur et propriétaire, voyageur par défaut', () => {
    expect(RegisterSchema.safeParse({ ...base, role: UserRole.OWNER }).success).toBe(true);
    const def = RegisterSchema.safeParse(base);
    expect(def.success && def.data.role).toBe(UserRole.TRAVELER);
  });

  it('exige un nom d\'agence pour un compte agence', () => {
    const agency = { ...base, role: UserRole.AGENCY_STAFF, agencyLicenseNumber: 'AGR-001' };
    expect(RegisterSchema.safeParse(agency).success).toBe(false);
    expect(RegisterSchema.safeParse({ ...agency, agencyName: '   ' }).success).toBe(false);
    expect(RegisterSchema.safeParse({ ...agency, agencyName: 'Ma Conciergerie' }).success).toBe(true);
  });
});
