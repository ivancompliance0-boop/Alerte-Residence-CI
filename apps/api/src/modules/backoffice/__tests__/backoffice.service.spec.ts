import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, NotFoundException } from '@nestjs/common';
import { UserRole, SubscriptionPlan, PropertyStatus } from '@alerte-residence/shared';

vi.mock('../../../database/entities', () => ({
  User: class User {},
  Organization: class Organization {},
  RefreshToken: class RefreshToken {},
  Property: class Property {},
  Booking: class Booking {},
  Payment: class Payment {},
  Subscription: class Subscription {},
  Rating: class Rating {},
  ContactMessage: class ContactMessage {},
  Notification: class Notification {},
}));

import {
  BackofficeService,
  ListUsersQuerySchema,
  ListPropertiesQuerySchema,
  SetModerationSchema,
  maskPhone,
} from '../backoffice.service';
import { User, RefreshToken, Property, Notification, Subscription } from '../../../database/entities';

const operator = { id: 'op-1', email: 'equipe@example.ci', role: UserRole.ADMIN };

function buildService(target: any) {
  const tokenUpdate = vi.fn();
  const saved: any[] = [];
  const whereCalls: any[] = [];
  const qb: any = {
    leftJoinAndSelect: () => qb,
    where: (sql: string, params: any) => {
      whereCalls.push({ sql, params });
      return qb;
    },
    andWhere: () => qb,
    orderBy: () => qb,
    skip: () => qb,
    take: () => qb,
    getManyAndCount: async () => [[], 0],
  };
  const dataSource = {
    getRepository: (entity: unknown) => {
      if (entity === User) {
        return {
          findOne: async () => target,
          save: async (u: any) => {
            saved.push({ ...u });
            return u;
          },
          createQueryBuilder: () => qb,
        };
      }
      if (entity === RefreshToken) return { update: tokenUpdate };
      throw new Error('Dépôt inattendu');
    },
  };
  const service = new BackofficeService(dataSource as any, { log: vi.fn() } as any);
  return { service, tokenUpdate, saved, whereCalls };
}

describe('BackofficeService', () => {
  it('suspend un compte et révoque toutes ses sessions', async () => {
    const target = { id: 'u1', role: UserRole.OWNER, suspendedAt: null, createdAt: new Date() };
    const { service, tokenUpdate, saved } = buildService(target);
    const res = await service.setSuspension('u1', { suspended: true }, operator);
    expect(res.suspendedAt).toBeInstanceOf(Date);
    expect(saved[0].suspendedAt).toBeInstanceOf(Date);
    expect(tokenUpdate).toHaveBeenCalledWith({ userId: 'u1' }, { isRevoked: true });
  });

  it('réactive un compte sans toucher aux sessions', async () => {
    const target = { id: 'u1', role: UserRole.TRAVELER, suspendedAt: new Date(), createdAt: new Date() };
    const { service, tokenUpdate } = buildService(target);
    const res = await service.setSuspension('u1', { suspended: false }, operator);
    expect(res.suspendedAt).toBeNull();
    expect(tokenUpdate).not.toHaveBeenCalled();
  });

  it('traite un compte interne comme introuvable', async () => {
    const target = { id: 'a1', role: UserRole.ADMIN, suspendedAt: null, createdAt: new Date() };
    const { service, saved } = buildService(target);
    await expect(service.setSuspension('a1', { suspended: true }, operator)).rejects.toBeInstanceOf(NotFoundException);
    expect(saved).toHaveLength(0);
  });

  it('ne liste jamais les comptes internes', async () => {
    const { service, whereCalls } = buildService(null);
    await service.listUsers(ListUsersQuerySchema.parse({}));
    expect(whereCalls[0].params.roles).toEqual([UserRole.TRAVELER, UserRole.OWNER, UserRole.AGENCY_STAFF]);
    expect(ListUsersQuerySchema.safeParse({ role: UserRole.ADMIN }).success).toBe(false);
  });

  it('affiche la formule de l\'agence pour un membre d\'agence abonnée', async () => {
    const future = new Date(Date.now() + 86400000);
    const target = {
      id: 'u2',
      role: UserRole.AGENCY_STAFF,
      suspendedAt: null,
      createdAt: new Date(),
      organization: { id: 'o1', name: 'Agence', entitledUntil: future, subscriptionPlan: SubscriptionPlan.PRO_GOLDEN },
    };
    const { service } = buildService(target);
    const res = await service.setSuspension('u2', { suspended: false }, operator);
    expect(res.subscriptionPlan).toBe(SubscriptionPlan.PRO_GOLDEN);
    expect(res.entitledUntil).toEqual(future);
  });

  describe('retrait d\'une annonce par l\'équipe', () => {
    function buildModeration(property: any) {
      const saved: any[] = [];
      const notifications: any[] = [];
      const audit = vi.fn();
      const dataSource = {
        getRepository: (entity: unknown) => {
          if (entity === Property) {
            return {
              findOne: async () => property,
              save: async (p: any) => {
                saved.push({ ...p });
                return p;
              },
            };
          }
          if (entity === Notification) {
            return {
              create: (n: any) => n,
              save: async (n: any) => {
                notifications.push(n);
                return n;
              },
            };
          }
          throw new Error('Dépôt inattendu');
        },
      };
      const service = new BackofficeService(dataSource as any, { log: audit } as any);
      return { service, saved, notifications, audit };
    }

    const listing = () => ({
      id: 'p1',
      title: 'Studio Cocody',
      ownerId: 'u1',
      status: PropertyStatus.PUBLISHED,
      moderatedAt: null as Date | null,
      moderationReason: null as string | null,
      photos: [{ url: '/a.jpg', displayOrder: 0 }],
      createdAt: new Date(),
    });

    it('exige un motif pour retirer une annonce', () => {
      expect(SetModerationSchema.safeParse({ moderated: true }).success).toBe(false);
      expect(SetModerationSchema.safeParse({ moderated: true, reason: 'non' }).success).toBe(false);
      expect(SetModerationSchema.safeParse({ moderated: true, reason: 'Photos trompeuses' }).success).toBe(true);
      expect(SetModerationSchema.safeParse({ moderated: false }).success).toBe(true);
    });

    it('retire l\'annonce du site, prévient l\'hôte et trace l\'action', async () => {
      const { service, saved, notifications, audit } = buildModeration(listing());
      const res = await service.setPropertyModeration('p1', { moderated: true, reason: 'Photos trompeuses' }, operator);
      expect(res.status).toBe(PropertyStatus.SUSPENDED);
      expect(res.moderatedAt).toBeInstanceOf(Date);
      expect(res.moderationReason).toBe('Photos trompeuses');
      expect(saved[0].status).toBe(PropertyStatus.SUSPENDED);
      expect(notifications[0].userId).toBe('u1');
      expect(notifications[0].content).toContain('Photos trompeuses');
      expect(audit.mock.calls[0][0].action).toBe('PROPERTY_MODERATED');
    });

    it('rétablit une annonce retirée et la remet en ligne', async () => {
      const property = { ...listing(), status: PropertyStatus.SUSPENDED, moderatedAt: new Date(), moderationReason: 'Photos trompeuses' };
      const { service, notifications, audit } = buildModeration(property);
      const res = await service.setPropertyModeration('p1', { moderated: false }, operator);
      expect(res.status).toBe(PropertyStatus.PUBLISHED);
      expect(res.moderatedAt).toBeNull();
      expect(res.moderationReason).toBeNull();
      expect(notifications).toHaveLength(1);
      expect(audit.mock.calls[0][0].action).toBe('PROPERTY_RESTORED');
    });

    it('refuse de rétablir une annonce qui n\'a pas été retirée, ou de la retirer deux fois', async () => {
      const a = buildModeration(listing());
      await expect(a.service.setPropertyModeration('p1', { moderated: false }, operator)).rejects.toBeInstanceOf(BadRequestException);
      const b = buildModeration({ ...listing(), moderatedAt: new Date() });
      await expect(
        b.service.setPropertyModeration('p1', { moderated: true, reason: 'Encore un motif' }, operator),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(a.saved).toHaveLength(0);
      expect(b.saved).toHaveLength(0);
    });

    it('répond « introuvable » pour une annonce inconnue', async () => {
      const { service } = buildModeration(null);
      await expect(service.setPropertyModeration('p9', { moderated: false }, operator)).rejects.toBeInstanceOf(NotFoundException);
    });

    it('accepte le filtre « retirée par l\'équipe » et refuse un statut inconnu', () => {
      expect(ListPropertiesQuerySchema.safeParse({ status: 'moderated' }).success).toBe(true);
      expect(ListPropertiesQuerySchema.safeParse({ status: 'supprimee' }).success).toBe(false);
    });
  });

  it('compte les abonnés (titulaires distincts d\'une formule en cours), pas les lignes d\'abonnement', async () => {
    const calls: string[] = [];
    const qb: any = {
      select: (sql: string) => (calls.push(sql), qb),
      where: (sql: string) => (calls.push(sql), qb),
      andWhere: (sql: string) => (calls.push(sql), qb),
      getRawOne: async () => ({ count: '2' }),
    };
    const dataSource = {
      getRepository: (entity: unknown) => {
        if (entity === Subscription) return { createQueryBuilder: () => qb };
        throw new Error('Dépôt inattendu');
      },
    };
    const service = new BackofficeService(dataSource as any, { log: vi.fn() } as any);
    expect(await service.countActiveSubscribers()).toBe(2);
    expect(calls[0]).toContain('COUNT(DISTINCT COALESCE(s.organizationId, s.userId))');
    expect(calls.some((c) => c.includes('s.endsAt > :now'))).toBe(true);
  });

  it('ne transmet que les 4 derniers chiffres du numéro de paiement', () => {
    expect(maskPhone('+225 07 01 02 03 04')).toBe('•••• 0304');
    expect(maskPhone('0304')).toBe('••••');
    expect(maskPhone(null)).toBeNull();
  });
});
