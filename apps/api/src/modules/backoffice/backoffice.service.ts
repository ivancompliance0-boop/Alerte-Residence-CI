import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { z } from 'zod';
import {
  User,
  Organization,
  RefreshToken,
  Property,
  Booking,
  Payment,
  Subscription,
  Rating,
  ContactMessage,
  Notification,
} from '../../database/entities';
import {
  UserRole,
  PropertyStatus,
  BookingStatus,
  PaymentStatus,
  SubscriptionStatus,
  RatingStatus,
} from '@alerte-residence/shared';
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

const paging = {
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(25),
};

/** « moderated » = retirée par l'équipe ; « suspended » = dépubliée par l'hôte lui-même. */
export const ListPropertiesQuerySchema = z.object({
  status: z.enum(['published', 'draft', 'suspended', 'moderated']).optional(),
  q: z.string().trim().max(100).optional(),
  ...paging,
});
export type ListPropertiesQuery = z.infer<typeof ListPropertiesQuerySchema>;

export const SetModerationSchema = z
  .object({
    moderated: z.boolean(),
    reason: z.string().trim().max(300).optional(),
  })
  .refine((v) => !v.moderated || (v.reason?.length ?? 0) >= 5, {
    message: "Indiquez le motif du retrait (5 caractères au moins) : il est transmis à l'hôte.",
    path: ['reason'],
  });
export type SetModerationDto = z.infer<typeof SetModerationSchema>;

export const ListPaymentsQuerySchema = z.object({
  status: z.nativeEnum(PaymentStatus).optional(),
  ...paging,
});
export type ListPaymentsQuery = z.infer<typeof ListPaymentsQuerySchema>;

export const ListBookingsQuerySchema = z.object({
  status: z.nativeEnum(BookingStatus).optional(),
  ...paging,
});
export type ListBookingsQuery = z.infer<typeof ListBookingsQuerySchema>;

/** Le numéro de paiement ne sert qu'à reconnaître une opération : seuls les 4 derniers chiffres sont transmis. */
export function maskPhone(phone?: string | null): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  return digits.length <= 4 ? '••••' : `•••• ${digits.slice(-4)}`;
}

function pageOf<T>(items: T[], total: number, query: { page: number; limit: number }) {
  return { items, total, page: query.page, limit: query.limit, totalPages: Math.ceil(total / query.limit) };
}

const DAY_MS = 24 * 3600 * 1000;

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

  /** Chiffres et éléments à traiter affichés à l'accueil de l'espace administrateur. */
  async getOverview() {
    const users = this.dataSource.getRepository(User);
    const properties = this.dataSource.getRepository(Property);
    const bookings = this.dataSource.getRepository(Booking);
    const payments = this.dataSource.getRepository(Payment);
    const now = new Date();

    const roleRows: { role: UserRole; count: string }[] = await users
      .createQueryBuilder('u')
      .select('u.role', 'role')
      .addSelect('COUNT(*)', 'count')
      .where('u.role IN (:...roles)', { roles: [...MANAGED_ROLES] })
      .groupBy('u.role')
      .getRawMany();
    const byRole = (role: UserRole) => parseInt(roleRows.find((r) => r.role === role)?.count ?? '0', 10);

    const managed = () => users.createQueryBuilder('u').where('u.role IN (:...roles)', { roles: [...MANAGED_ROLES] });
    const newUsers7d = await managed()
      .andWhere('u.createdAt > :since', { since: new Date(now.getTime() - 7 * DAY_MS) })
      .getCount();
    const suspendedUsers = await managed().andWhere('u.suspendedAt IS NOT NULL').getCount();

    const propertyRows: { status: PropertyStatus; moderated: boolean; count: string }[] = await properties
      .createQueryBuilder('p')
      .select('p.status', 'status')
      .addSelect('p.moderatedAt IS NOT NULL', 'moderated')
      .addSelect('COUNT(*)', 'count')
      .groupBy('p.status')
      .addGroupBy('p.moderatedAt IS NOT NULL')
      .getRawMany();
    const countProperties = (match: (r: { status: PropertyStatus; moderated: boolean }) => boolean) =>
      propertyRows.filter(match).reduce((sum, r) => sum + parseInt(r.count, 10), 0);

    const bookingRows: { status: BookingStatus; count: string }[] = await bookings
      .createQueryBuilder('b')
      .select('b.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('b.status')
      .getRawMany();
    const bookingCount = (status: BookingStatus) => parseInt(bookingRows.find((r) => r.status === status)?.count ?? '0', 10);

    const revenue = await payments
      .createQueryBuilder('p')
      .select('COALESCE(SUM(p.amountCfa), 0)', 'total')
      .addSelect('COALESCE(SUM(CASE WHEN p.updatedAt > :since THEN p.amountCfa ELSE 0 END), 0)', 'recent')
      .where('p.status = :status', { status: PaymentStatus.SUCCESS })
      .setParameter('since', new Date(now.getTime() - 30 * DAY_MS))
      .getRawOne<{ total: string; recent: string }>();

    const recentUsers = await managed().leftJoinAndSelect('u.organization', 'o').orderBy('u.createdAt', 'DESC').take(5).getMany();
    const recentPayments = await this.paymentsQuery()
      .where('p.status = :status', { status: PaymentStatus.SUCCESS })
      .orderBy('p.updatedAt', 'DESC')
      .take(5)
      .getMany();

    return {
      users: {
        total: roleRows.reduce((sum, r) => sum + parseInt(r.count, 10), 0),
        travelers: byRole(UserRole.TRAVELER),
        owners: byRole(UserRole.OWNER),
        agencyStaff: byRole(UserRole.AGENCY_STAFF),
        newLast7Days: newUsers7d,
        suspended: suspendedUsers,
      },
      properties: {
        total: countProperties(() => true),
        published: countProperties((r) => r.status === PropertyStatus.PUBLISHED),
        draft: countProperties((r) => r.status === PropertyStatus.DRAFT),
        moderated: countProperties((r) => r.moderated),
      },
      bookings: {
        total: bookingRows.reduce((sum, r) => sum + parseInt(r.count, 10), 0),
        pending: bookingCount(BookingStatus.PENDING),
        confirmed: bookingCount(BookingStatus.CONFIRMED),
        completed: bookingCount(BookingStatus.COMPLETED),
      },
      activeSubscribers: await this.countActiveSubscribers(now),
      revenue: {
        totalCfa: parseInt(revenue?.total ?? '0', 10),
        last30DaysCfa: parseInt(revenue?.recent ?? '0', 10),
      },
      todo: await this.getTodoCounts(),
      recentUsers: recentUsers.map((u) => this.formatUser(u)),
      recentPayments: recentPayments.map((p) => this.formatPayment(p)),
      generatedAt: now.toISOString(),
    };
  }

  /** Ce qui attend une action de l'équipe : sert aussi aux pastilles du menu. */
  async getTodoCounts() {
    return {
      pendingRatings: await this.dataSource.getRepository(Rating).count({ where: { status: RatingStatus.PENDING } }),
      unhandledMessages: await this.dataSource
        .getRepository(ContactMessage)
        .createQueryBuilder('m')
        .where('m.handledAt IS NULL')
        .getCount(),
    };
  }

  /**
   * Nombre de comptes (ou d'agences) qui ont une formule payante en cours.
   * Un renouvellement crée un nouvel abonnement sans clore le précédent : on compte donc
   * les titulaires, pas les lignes d'abonnement.
   */
  async countActiveSubscribers(now = new Date()): Promise<number> {
    const row = await this.dataSource
      .getRepository(Subscription)
      .createQueryBuilder('s')
      .select('COUNT(DISTINCT COALESCE(s.organizationId, s.userId))', 'count')
      .where('s.status = :status', { status: SubscriptionStatus.ACTIVE })
      .andWhere('s.endsAt > :now', { now })
      .getRawOne<{ count: string }>();
    return parseInt(row?.count ?? '0', 10);
  }

  async listProperties(query: ListPropertiesQuery) {
    const qb = this.dataSource
      .getRepository(Property)
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.owner', 'owner')
      .leftJoinAndSelect('p.organization', 'o')
      .leftJoinAndSelect('p.photos', 'photos')
      .where('1 = 1');

    if (query.status === 'moderated') {
      qb.andWhere('p.moderatedAt IS NOT NULL');
    } else if (query.status) {
      qb.andWhere('p.status = :status AND p.moderatedAt IS NULL', { status: query.status });
    }

    if (query.q) {
      qb.andWhere(
        '(LOWER(p.title) LIKE :q OR LOWER(p.commune) LIKE :q OR LOWER(owner.fullName) LIKE :q OR LOWER(owner.email) LIKE :q OR LOWER(o.name) LIKE :q)',
        { q: `%${query.q.toLowerCase()}%` },
      );
    }

    const [items, total] = await qb
      .orderBy('p.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    return pageOf(items.map((p) => this.formatProperty(p)), total, query);
  }

  /** Retire une annonce du site (avec un motif transmis à l'hôte) ou la rétablit. */
  async setPropertyModeration(propertyId: string, dto: SetModerationDto, operator: any) {
    const repo = this.dataSource.getRepository(Property);
    const property = await repo.findOne({ where: { id: propertyId }, relations: ['owner', 'organization', 'photos'] });
    if (!property) throw new NotFoundException('Annonce introuvable.');

    if (dto.moderated) {
      if (property.moderatedAt) throw new BadRequestException("Cette annonce est déjà retirée par l'équipe.");
      property.moderatedAt = new Date();
      property.moderationReason = dto.reason!;
      property.status = PropertyStatus.SUSPENDED;
    } else {
      if (!property.moderatedAt) throw new BadRequestException("Cette annonce n'a pas été retirée par l'équipe.");
      property.moderatedAt = null;
      property.moderationReason = null;
      // Une annonce sans photo ne peut pas être en ligne : elle retourne alors en brouillon.
      property.status = property.photos?.length ? PropertyStatus.PUBLISHED : PropertyStatus.DRAFT;
    }
    await repo.save(property);

    const notifications = this.dataSource.getRepository(Notification);
    await notifications.save(
      notifications.create({
        userId: property.ownerId,
        title: dto.moderated ? 'Annonce retirée du site' : 'Annonce rétablie',
        content: dto.moderated
          ? `Votre annonce « ${property.title} » a été retirée par l'équipe Alerte Résidence. Motif : ${dto.reason}`
          : `Votre annonce « ${property.title} » est de nouveau visible sur le site.`,
        type: dto.moderated ? 'warning' : 'success',
        link: '/proprietaire/annonces',
      }),
    );

    await this.auditService.log({
      action: dto.moderated ? 'PROPERTY_MODERATED' : 'PROPERTY_RESTORED',
      entityName: 'Property',
      entityId: property.id,
      userId: operator.id,
      userEmail: operator.email,
      userRole: operator.role,
      details: dto.moderated ? { reason: dto.reason } : undefined,
    });

    return this.formatProperty(property);
  }

  async listPayments(query: ListPaymentsQuery) {
    const qb = this.paymentsQuery().where('1 = 1');
    if (query.status) qb.andWhere('p.status = :status', { status: query.status });

    const [items, total] = await qb
      .orderBy('p.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const rows: { status: PaymentStatus; count: string; total: string }[] = await this.dataSource
      .getRepository(Payment)
      .createQueryBuilder('p')
      .select('p.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .addSelect('COALESCE(SUM(p.amountCfa), 0)', 'total')
      .groupBy('p.status')
      .getRawMany();
    const stat = (status: PaymentStatus) => {
      const row = rows.find((r) => r.status === status);
      return { count: parseInt(row?.count ?? '0', 10), amountCfa: parseInt(row?.total ?? '0', 10) };
    };

    return {
      ...pageOf(items.map((p) => this.formatPayment(p)), total, query),
      summary: {
        success: stat(PaymentStatus.SUCCESS),
        pending: stat(PaymentStatus.PENDING),
        failed: stat(PaymentStatus.FAILED),
        cancelled: stat(PaymentStatus.CANCELLED),
      },
    };
  }

  async listBookings(query: ListBookingsQuery) {
    const repo = this.dataSource.getRepository(Booking);
    const qb = repo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'p')
      .leftJoinAndSelect('p.owner', 'owner')
      .leftJoinAndSelect('p.organization', 'o')
      .leftJoinAndSelect('b.guestUser', 'guest')
      .where('1 = 1');
    if (query.status) qb.andWhere('b.status = :status', { status: query.status });

    const [items, total] = await qb
      .orderBy('b.createdAt', 'DESC')
      .skip((query.page - 1) * query.limit)
      .take(query.limit)
      .getManyAndCount();

    const rows: { status: BookingStatus; count: string }[] = await repo
      .createQueryBuilder('b')
      .select('b.status', 'status')
      .addSelect('COUNT(*)', 'count')
      .groupBy('b.status')
      .getRawMany();
    const summary = Object.fromEntries(
      Object.values(BookingStatus).map((status) => [status, parseInt(rows.find((r) => r.status === status)?.count ?? '0', 10)]),
    ) as Record<BookingStatus, number>;

    return {
      ...pageOf(
        items.map((b) => ({
          id: b.id,
          status: b.status,
          property: b.property ? { id: b.property.id, title: b.property.title, commune: b.property.commune } : null,
          guest: b.guestUser
            ? { fullName: b.guestUser.fullName, email: b.guestUser.email, phone: b.guestPhone ?? b.guestUser.phone ?? null }
            : null,
          hostName: b.property?.organization?.name ?? b.property?.owner?.fullName ?? null,
          checkInDate: b.checkInDate,
          checkOutDate: b.checkOutDate,
          nightsCount: b.nightsCount,
          guestsCount: b.guestsCount,
          totalAmountCfa: b.totalAmountCfa,
          createdAt: b.createdAt,
        })),
        total,
        query,
      ),
      summary,
    };
  }

  private paymentsQuery() {
    return this.dataSource
      .getRepository(Payment)
      .createQueryBuilder('p')
      .leftJoinAndSelect('p.subscription', 's')
      .leftJoinAndSelect('s.user', 'su')
      .leftJoinAndSelect('s.organization', 'so')
      .leftJoinAndSelect('p.boost', 'b')
      .leftJoinAndSelect('b.property', 'bp')
      .leftJoinAndSelect('bp.owner', 'bo');
  }

  private formatPayment(p: Payment) {
    const sub = p.subscription;
    const boostOwner = p.boost?.property?.owner;
    return {
      id: p.id,
      reference: p.transactionReference,
      kind: p.boostId ? ('boost' as const) : p.subscriptionId ? ('subscription' as const) : ('other' as const),
      plan: sub?.plan ?? null,
      durationMonths: sub?.durationMonths ?? null,
      boostTier: p.boost?.tier ?? null,
      propertyTitle: p.boost?.property?.title ?? null,
      payerName: sub?.organization?.name ?? sub?.user?.fullName ?? boostOwner?.fullName ?? null,
      payerEmail: sub?.user?.email ?? sub?.organization?.contactEmail ?? boostOwner?.email ?? null,
      amountCfa: p.amountCfa,
      method: p.paymentMethod,
      phone: maskPhone(p.phoneNumber),
      status: p.status,
      errorMessage: p.status === PaymentStatus.FAILED ? p.errorMessage ?? null : null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  private formatProperty(p: Property) {
    const photos = [...(p.photos ?? [])].sort((a, b) => a.displayOrder - b.displayOrder);
    return {
      id: p.id,
      title: p.title,
      type: p.type,
      commune: p.commune,
      status: p.status,
      moderatedAt: p.moderatedAt ?? null,
      moderationReason: p.moderatedAt ? p.moderationReason ?? null : null,
      pricePerNightCfa: p.pricePerNightCfa,
      coverUrl: photos[0]?.thumbnailUrl ?? photos[0]?.url ?? null,
      photosCount: photos.length,
      owner: p.owner ? { id: p.owner.id, fullName: p.owner.fullName, email: p.owner.email, phone: p.owner.phone ?? null } : null,
      organization: p.organization ? { id: p.organization.id, name: p.organization.name } : null,
      createdAt: p.createdAt,
    };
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
