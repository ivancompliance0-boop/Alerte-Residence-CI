import { describe, it, expect, vi } from 'vitest';
import { NotFoundException } from '@nestjs/common';
import { UserRole, SubscriptionPlan } from '@alerte-residence/shared';

vi.mock('../../../database/entities', () => ({
  User: class User {},
  Organization: class Organization {},
  RefreshToken: class RefreshToken {},
}));

import { BackofficeService, ListUsersQuerySchema } from '../backoffice.service';
import { User, RefreshToken } from '../../../database/entities';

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
});
