import { Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { z } from 'zod';
import { User, Organization, RefreshToken } from '../../database/entities';
import { UserRole } from '@alerte-residence/shared';
import { AuditService } from '../audit/audit.service';

/** Comptes gérés par le back-office : jamais les comptes internes eux-mêmes. */
const MANAGED_ROLES = [UserRole.TRAVELER, UserRole.OWNER, UserRole.AGENCY_STAFF] as const;

export const ListUsersQuerySchema = z.object({
  role: z.enum(MANAGED_ROLES).optional(),
  q: z.string().trim().max(100).optional(),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
});
export type ListUsersQuery = z.infer<typeof ListUsersQuerySchema>;

export const SetSuspensionSchema = z.object({ suspended: z.boolean() });
export type SetSuspensionDto = z.infer<typeof SetSuspensionSchema>;

function isActiveUntil(date?: Date | null): boolean {
  return !!date && date > new Date();
}

@Injectable()
export class BackofficeService {
  constructor(
    private dataSource: DataSource,
    private auditService: AuditService,
  ) {}

  async listUsers(query: ListUsersQuery) {
    const qb = this.dataSource
      .getRepository(User)
      .createQueryBuilder('u')
      .leftJoinAndSelect('u.organization', 'o')
      .where('u.role IN (:...roles)', { roles: query.role ? [query.role] : [...MANAGED_ROLES] });

    if (query.q) {
      qb.andWhere('(LOWER(u.email) LIKE :q OR LOWER(u.fullName) LIKE :q OR LOWER(o.name) LIKE :q)', {
        q: `%${query.q.toLowerCase()}%`,
      });
    }

    const [users, total] = await qb
      .orderBy('u.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return {
      items: users.map((u) => this.formatUser(u)),
      total,
      page: query.page,
      limit: query.limit,
      totalPages: Math.ceil(total / query.limit),
    };
  }

  async setSuspension(userId: string, dto: SetSuspensionDto, operator: any) {
    const userRepo = this.dataSource.getRepository(User);
    const user = await userRepo.findOne({ where: { id: userId }, relations: ['organization'] });

    // Un compte interne est traité comme inexistant : il ne se gère que par script.
    if (!user || !(MANAGED_ROLES as readonly UserRole[]).includes(user.role)) {
      throw new NotFoundException('Compte introuvable.');
    }

    user.suspendedAt = dto.suspended ? new Date() : null;
    await userRepo.save(user);

    if (dto.suspended) {
      await this.dataSource.getRepository(RefreshToken).update({ userId: user.id }, { isRevoked: true });
    }

    await this.auditService.log({
      action: dto.suspended ? 'USER_SUSPENDED' : 'USER_REACTIVATED',
      entityName: 'User',
      entityId: user.id,
      userId: operator.id,
      userEmail: operator.email,
      userRole: operator.role,
    });

    return this.formatUser(user);
  }

  async listOrganizations() {
    const orgs = await this.dataSource
      .getRepository(Organization)
      .createQueryBuilder('o')
      .loadRelationCountAndMap('o.membersCount', 'o.members')
      .loadRelationCountAndMap('o.propertiesCount', 'o.managedProperties')
      .orderBy('o.createdAt', 'DESC')
      .getMany();

    return orgs.map((o: Organization & { membersCount?: number; propertiesCount?: number }) => ({
      id: o.id,
      name: o.name,
      commune: o.commune,
      contactEmail: o.contactEmail,
      contactPhone: o.contactPhone,
      agencyLicenseNumber: o.agencyLicenseNumber,
      subscriptionPlan: isActiveUntil(o.entitledUntil) ? o.subscriptionPlan : null,
      entitledUntil: o.entitledUntil ?? null,
      membersCount: o.membersCount ?? 0,
      propertiesCount: o.propertiesCount ?? 0,
      createdAt: o.createdAt,
    }));
  }

  private formatUser(u: User) {
    // Un membre d'agence bénéficie de la formule de son agence ; sinon de la sienne.
    const orgActive = isActiveUntil(u.organization?.entitledUntil);
    const userActive = isActiveUntil(u.premiumUntil);
    const subscriptionPlan = orgActive ? u.organization!.subscriptionPlan : userActive ? u.subscriptionPlan ?? null : null;
    const entitledUntil = orgActive ? u.organization!.entitledUntil : userActive ? u.premiumUntil : null;

    return {
      id: u.id,
      email: u.email,
      fullName: u.fullName,
      phone: u.phone ?? null,
      role: u.role,
      commune: u.commune ?? null,
      agencyRole: u.agencyRole ?? null,
      organization: u.organization ? { id: u.organization.id, name: u.organization.name } : null,
      subscriptionPlan,
      entitledUntil: entitledUntil ?? null,
      suspendedAt: u.suspendedAt ?? null,
      createdAt: u.createdAt,
    };
  }
}
