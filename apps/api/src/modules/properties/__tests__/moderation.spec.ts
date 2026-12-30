import { describe, it, expect, vi } from 'vitest';
import { ForbiddenException, NotFoundException } from '@nestjs/common';
import { UserRole, PropertyStatus } from '@alerte-residence/shared';

vi.mock('../../../database/entities', () => ({
  Payment: class Payment {},
  Subscription: class Subscription {},
  User: class User {},
  Organization: class Organization {},
  Booking: class Booking {},
  Notification: class Notification {},
  PropertyBoost: class PropertyBoost {},
  Property: class Property {},
  PropertyPhoto: class PropertyPhoto {},
}));

import { PropertiesService } from '../properties.service';

function buildService(property: any) {
  const save = vi.fn();
  const dataSource = { getRepository: () => ({ findOne: async () => property, save }) };
  const service = new PropertiesService(dataSource as any, {} as any, {} as any, {} as any, { sendPropertyPublishedEmail: vi.fn() } as any);
  const findById = vi.spyOn(service, 'findById').mockResolvedValue({ id: property?.id } as any);
  return { service, save, findById };
}

const withdrawn = () => ({
  id: 'p1',
  ownerId: 'hote',
  organizationId: 'agence-1',
  status: PropertyStatus.SUSPENDED,
  moderatedAt: new Date(),
  moderationReason: 'Photos trompeuses',
  photos: [{ url: '/a.jpg' }],
});

describe("Annonce retirée par l'équipe", () => {
  it("n'existe plus pour un visiteur ni pour un autre compte", async () => {
    const { service, findById } = buildService(withdrawn());
    await expect(service.findVisibleById('p1', null)).rejects.toBeInstanceOf(NotFoundException);
    await expect(service.findVisibleById('p1', { id: 'voyageur', role: UserRole.TRAVELER })).rejects.toBeInstanceOf(NotFoundException);
    await expect(
      service.findVisibleById('p1', { id: 'autre', role: UserRole.AGENCY_STAFF, organizationId: 'agence-2' }),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(findById).not.toHaveBeenCalled();
  });

  it("reste visible de son hôte, de son agence et de l'équipe", async () => {
    const { service, findById } = buildService(withdrawn());
    await service.findVisibleById('p1', { id: 'hote', role: UserRole.OWNER });
    await service.findVisibleById('p1', { id: 'collegue', role: UserRole.AGENCY_STAFF, organizationId: 'agence-1' });
    await service.findVisibleById('p1', { id: 'equipe', role: UserRole.ADMIN });
    expect(findById).toHaveBeenCalledTimes(3);
  });

  it('ne change rien pour une annonce qui n\'a pas été retirée', async () => {
    const { service, findById } = buildService({ ...withdrawn(), moderatedAt: null, status: PropertyStatus.PUBLISHED });
    await service.findVisibleById('p1', null);
    expect(findById).toHaveBeenCalledTimes(1);
  });

  it("ne peut pas être republiée par l'hôte", async () => {
    const { service, save } = buildService(withdrawn());
    await expect(
      service.publish('p1', { id: 'hote', role: UserRole.OWNER, email: 'h@example.ci', fullName: 'Hôte' }, { declarationAccepted: true } as any),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(save).not.toHaveBeenCalled();
  });
});
