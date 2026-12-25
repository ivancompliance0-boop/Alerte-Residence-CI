import { describe, it, expect, vi } from 'vitest';
import { ForbiddenException } from '@nestjs/common';
import { UserRole } from '@alerte-residence/shared';

vi.mock('../../../database/entities', () => ({
  Booking: class Booking {},
  Property: class Property {},
}));

import { DashboardsService } from '../dashboards.service';

function buildService() {
  const filters: Array<{ sql: string; params: Record<string, unknown> }> = [];
  const qb: any = {
    andWhere: (sql: string, params: Record<string, unknown>) => {
      filters.push({ sql, params });
      return qb;
    },
    getMany: async () => [],
  };
  const dataSource = { getRepository: () => ({ createQueryBuilder: () => qb }) };
  return { service: new DashboardsService(dataSource as any), filters };
}

const owner = { id: 'owner-1', role: UserRole.OWNER, organizationId: null };
const agency = { id: 'staff-1', role: UserRole.AGENCY_STAFF, organizationId: 'org-mine' };
const orphanAgency = { id: 'staff-2', role: UserRole.AGENCY_STAFF, organizationId: null };
const admin = { id: 'admin-1', role: UserRole.ADMIN, organizationId: null };

describe('DashboardsService — périmètre des données', () => {
  it('un propriétaire ne peut pas cibler une autre agence via organizationId', async () => {
    const { service, filters } = buildService();
    await service.getSummary(owner, { organizationId: 'org-victime' });
    expect(filters).toEqual([{ sql: 'p.ownerId = :ownerId', params: { ownerId: 'owner-1' } }]);
  });

  it('une agence reste limitée à sa propre organisation', async () => {
    const { service, filters } = buildService();
    await service.getSummary(agency, { organizationId: 'org-victime' });
    expect(filters).toEqual([{ sql: 'p.organizationId = :orgId', params: { orgId: 'org-mine' } }]);
  });

  it('un compte agence sans organisation est refusé (résumé et export)', async () => {
    const { service, filters } = buildService();
    await expect(service.getSummary(orphanAgency, {})).rejects.toBeInstanceOf(ForbiddenException);
    await expect(service.exportData(orphanAgency, { format: 'json' })).rejects.toBeInstanceOf(ForbiddenException);
    expect(filters).toHaveLength(0);
  });

  it('l\'export d\'un propriétaire est limité à ses biens', async () => {
    const { service, filters } = buildService();
    await service.exportData(owner, { format: 'json' });
    expect(filters).toEqual([{ sql: 'p.ownerId = :ownerId', params: { ownerId: 'owner-1' } }]);
  });

  it('l\'administrateur peut cibler une agence précise', async () => {
    const { service, filters } = buildService();
    await service.getSummary(admin, { organizationId: 'org-x' });
    expect(filters).toEqual([{ sql: 'p.organizationId = :orgId', params: { orgId: 'org-x' } }]);
  });

  it('un voyageur est refusé', async () => {
    const { service } = buildService();
    await expect(service.getSummary({ id: 't', role: UserRole.TRAVELER }, {})).rejects.toBeInstanceOf(ForbiddenException);
  });
});
