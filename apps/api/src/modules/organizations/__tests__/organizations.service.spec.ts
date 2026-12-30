import { describe, it, expect, vi } from 'vitest';

vi.mock('../../../database/entities', () => ({
  Organization: class Organization {},
  User: class User {},
}));

// Module natif inutile ici, et qui ne se charge qu'une fois par processus de test.
vi.mock('bcrypt', () => ({ hash: vi.fn() }));

import { OrganizationsService } from '../organizations.service';

describe('OrganizationsService — fiche publique d\'une agence', () => {
  const PRIVATE_FIELDS = ['contactPhone', 'agencyLicenseNumber', 'subscriptionPlan', 'entitledUntil'];

  it.each(['findAll', 'findById'] as const)('%s ne sélectionne aucun champ privé', async (method) => {
    const find = vi.fn().mockResolvedValue([]);
    const findOne = vi.fn().mockResolvedValue(null);
    const service = new OrganizationsService({ getRepository: () => ({ find, findOne }) } as any, {} as any);

    if (method === 'findAll') await service.findAll();
    else await service.findById('2d98d8b4-f7b1-4c66-9724-4a7c64c741aa');

    const select: string[] = (method === 'findAll' ? find : findOne).mock.calls[0][0].select;
    expect(select).toEqual(expect.arrayContaining(['id', 'name', 'commune']));
    for (const field of PRIVATE_FIELDS) expect(select).not.toContain(field);
  });
});
