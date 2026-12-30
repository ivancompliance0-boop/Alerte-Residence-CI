import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { BadRequestException, ConflictException } from '@nestjs/common';
import { AgencyRole, UserRole } from '@alerte-residence/shared';

// Les entités TypeORM reposent sur emitDecoratorMetadata, non géré par esbuild : on les remplace par des jetons.
vi.mock('../../../database/entities', () => ({
  User: class User {},
  RefreshToken: class RefreshToken {},
  PasswordResetToken: class PasswordResetToken {},
  Organization: class Organization {},
}));

import { AuthService } from '../auth.service';
import { User, Organization, RefreshToken, PasswordResetToken } from '../../../database/entities';

function buildService(existingAgencyName: string | null) {
  const savedUsers: any[] = [];
  const savedOrgs: any[] = [];

  const orgRepo = {
    createQueryBuilder: () => {
      let requested = '';
      const qb = {
        where: (_sql: string, params: { name: string }) => {
          requested = params.name;
          return qb;
        },
        getExists: async () =>
          existingAgencyName !== null && requested.toLowerCase() === existingAgencyName.toLowerCase(),
      };
      return qb;
    },
    create: (data: any) => data,
    save: async (data: any) => {
      const org = { id: 'org-new', ...data };
      savedOrgs.push(org);
      return org;
    },
  };
  const userRepo = {
    findOne: async () => null,
    create: (data: any) => data,
    save: async (data: any) => {
      const user = { id: 'user-new', ...data };
      savedUsers.push(user);
      return user;
    },
  };
  const tokenRepo = { create: (d: any) => d, save: async (d: any) => d };

  const dataSource = {
    getRepository: (entity: unknown) => {
      if (entity === Organization) return orgRepo;
      if (entity === User) return userRepo;
      if (entity === RefreshToken) return tokenRepo;
      throw new Error('Dépôt inattendu');
    },
  };
  const jwtService = { sign: () => 'jwt' };
  const auditService = { log: vi.fn() };

  const service = new AuthService(dataSource as any, jwtService as any, auditService as any);
  return { service, savedUsers, savedOrgs };
}

const agencyDto = {
  email: 'pirate@example.ci',
  password: 'MotDePasse2026!',
  fullName: 'Pirate',
  role: UserRole.AGENCY_STAFF,
  agencyLicenseNumber: 'FAUX-001',
} as const;

describe('AuthService.register — agences', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('refuse de rattacher un inscrit à une agence existante (nom identique, casse ignorée)', async () => {
    const { service, savedUsers } = buildService('Riviera Conciergerie');
    await expect(
      service.register({ ...agencyDto, agencyName: '  riviera CONCIERGERIE ' } as any),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(savedUsers).toHaveLength(0);
  });

  it('crée une nouvelle agence dont l\'inscrit devient Manager', async () => {
    const { service, savedUsers, savedOrgs } = buildService('Riviera Conciergerie');
    await service.register({ ...agencyDto, agencyName: 'Nouvelle Agence' } as any);
    expect(savedOrgs).toHaveLength(1);
    expect(savedOrgs[0].name).toBe('Nouvelle Agence');
    expect(savedUsers[0].organizationId).toBe('org-new');
    expect(savedUsers[0].agencyRole).toBe(AgencyRole.MANAGER);
  });
});

describe('AuthService.login — séparation espace public / back-office', () => {
  const bcrypt = require('bcrypt');
  const password = 'MotDePasse2026!';
  const hash = bcrypt.hashSync(password, 4);

  function buildLoginService(role: UserRole, suspendedAt: Date | null = null) {
    const user = { id: 'u1', email: 'x@example.ci', role, passwordHash: hash, failedLoginAttempts: 0, lockedUntil: null, suspendedAt };
    const dataSource = {
      getRepository: (entity: unknown) => {
        if (entity === User) return { findOne: async () => user, save: async (u: any) => u };
        if (entity === RefreshToken) return { create: (d: any) => d, save: async (d: any) => d };
        throw new Error('Dépôt inattendu');
      },
    };
    return new AuthService(dataSource as any, { sign: () => 'jwt' } as any, { log: vi.fn() } as any);
  }

  const creds = { email: 'x@example.ci', password };

  it('refuse un compte interne sur l\'espace public avec le message d\'un mauvais mot de passe', async () => {
    await expect(buildLoginService(UserRole.ADMIN).login(creds)).rejects.toThrow('Identifiants incorrects.');
  });

  it('accepte le compte interne uniquement sur le back-office', async () => {
    const res = await buildLoginService(UserRole.ADMIN).login(creds, undefined, undefined, 'backoffice');
    expect(res.accessToken).toBe('jwt');
  });

  it('refuse un voyageur ou une agence sur le back-office', async () => {
    await expect(buildLoginService(UserRole.TRAVELER).login(creds, undefined, undefined, 'backoffice')).rejects.toThrow('Identifiants incorrects.');
    await expect(buildLoginService(UserRole.AGENCY_STAFF).login(creds, undefined, undefined, 'backoffice')).rejects.toThrow('Identifiants incorrects.');
  });

  it('accepte un propriétaire sur l\'espace public', async () => {
    const res = await buildLoginService(UserRole.OWNER).login(creds);
    expect(res.accessToken).toBe('jwt');
  });

  it('refuse un compte suspendu même avec le bon mot de passe', async () => {
    await expect(buildLoginService(UserRole.OWNER, new Date()).login(creds)).rejects.toThrow('suspendu');
  });
});

describe('AuthService.forgotPassword — confidentialité du jeton', () => {
  const originalEnv = process.env.NODE_ENV;

  function buildResetService() {
    const user = { id: 'u1', email: 'victime@example.ci' };
    const dataSource = {
      getRepository: (entity: unknown) => {
        if (entity === User) return { findOne: async () => user };
        if (entity === PasswordResetToken) return { create: (d: any) => d, save: async (d: any) => d };
        throw new Error('Dépôt inattendu');
      },
    };
    return new AuthService(dataSource as any, {} as any, { log: vi.fn() } as any);
  }

  afterEach(() => {
    process.env.NODE_ENV = originalEnv;
    vi.restoreAllMocks();
  });

  it('en production, le jeton n\'apparaît ni dans les logs ni dans la réponse', async () => {
    process.env.NODE_ENV = 'production';
    const logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    const res = await buildResetService().forgotPassword({ email: 'victime@example.ci' });
    expect(res).not.toHaveProperty('devResetToken');
    expect(logSpy).not.toHaveBeenCalled();
  });

  it('en développement, le jeton reste disponible pour la recette', async () => {
    process.env.NODE_ENV = 'development';
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const res: any = await buildResetService().forgotPassword({ email: 'victime@example.ci' });
    expect(res.devResetToken).toMatch(/^[0-9a-f]{64}$/);
  });
});

describe('AuthService.changePassword — utilisateur connecté', () => {
  const bcrypt = require('bcrypt');
  const current = 'MotDePasse2026!';

  function build() {
    const user: any = { id: 'u1', email: 'x@example.ci', role: UserRole.TRAVELER, passwordHash: bcrypt.hashSync(current, 4) };
    const revoke = vi.fn(async () => undefined);
    const issued: any[] = [];
    const dataSource = {
      getRepository: (entity: unknown) => {
        if (entity === User) return { findOne: async () => user, save: async (u: any) => u };
        if (entity === RefreshToken) return { update: revoke, create: (d: any) => d, save: async (d: any) => issued.push(d) };
        throw new Error('Dépôt inattendu');
      },
    };
    const service = new AuthService(dataSource as any, { sign: () => 'jwt' } as any, { log: vi.fn() } as any);
    return { service, user, revoke, issued };
  }

  it('refuse si le mot de passe actuel est faux, sans rien modifier', async () => {
    const { service, user, revoke } = build();
    const before = user.passwordHash;
    await expect(service.changePassword('u1', { currentPassword: 'Mauvais2026!', newPassword: 'Nouveau2027!!' })).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(user.passwordHash).toBe(before);
    expect(revoke).not.toHaveBeenCalled();
  });

  it('refuse un nouveau mot de passe identique à l\'actuel', async () => {
    const { service } = build();
    await expect(service.changePassword('u1', { currentPassword: current, newPassword: current })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('enregistre le nouveau mot de passe, déconnecte les autres appareils et garde celui-ci connecté', async () => {
    const { service, user, revoke, issued } = build();
    const res = await service.changePassword('u1', { currentPassword: current, newPassword: 'Nouveau2027!!' });
    expect(bcrypt.compareSync('Nouveau2027!!', user.passwordHash)).toBe(true);
    expect(revoke).toHaveBeenCalledWith({ userId: 'u1' }, { isRevoked: true });
    expect(issued).toHaveLength(1);
    expect(res.accessToken).toBe('jwt');
    expect(res.refreshToken).toMatch(/^[0-9a-f]{80}$/);
  });
});
