import { Injectable, Logger, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource, In } from 'typeorm';
import { Booking, Property, Notification, User } from '../../database/entities';
import {
  CreateBookingDto,
  UpdateBookingStatusDto,
  BookingStatus,
  PropertyStatus,
  UserRole,
  isValidBookingStatusTransition,
} from '@alerte-residence/shared';
import { PropertiesService } from '../properties/properties.service';
import { EmailService } from '../email/email.service';
import { AuditService } from '../audit/audit.service';
import { getRequestExpiryCutoff, REQUEST_EXPIRED_REASON, DATES_TAKEN_REASON } from '../../common/services/booking-request';

/** Statuts pour lesquels voyageur et hôte voient les coordonnées l'un de l'autre. */
const CONTACT_VISIBLE_STATUSES = [BookingStatus.PENDING, BookingStatus.CONFIRMED, BookingStatus.COMPLETED];

/**
 * Réservations en mise en relation : le voyageur envoie une demande, l'hôte l'accepte ou la refuse,
 * et chacun reçoit les coordonnées de l'autre. La plateforme n'encaisse pas le séjour : il se règle
 * directement entre le voyageur et l'hôte.
 */
@Injectable()
export class BookingsService {
  private readonly logger = new Logger(BookingsService.name);

  constructor(
    private dataSource: DataSource,
    private propertiesService: PropertiesService,
    private emailService: EmailService,
    private auditService: AuditService,
  ) {}

  async create(dto: CreateBookingDto, user: any, ipAddress?: string) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const propertyRepo = this.dataSource.getRepository(Property);

    if (dto.clientId) {
      const existing = await bookingRepo.findOne({ where: { clientId: dto.clientId } });
      if (existing) {
        return this.findById(existing.id, user);
      }
    }

    const property = await propertyRepo.findOne({
      where: { id: dto.propertyId },
      relations: ['owner', 'organization'],
    });
    if (!property) {
      throw new NotFoundException('Annonce introuvable.');
    }

    if (property.status !== PropertyStatus.PUBLISHED) {
      throw new BadRequestException('Cette annonce n\'est pas ouverte à la réservation.');
    }

    if (this.isHost(property, user)) {
      throw new ForbiddenException('Vous ne pouvez pas réserver un bien que vous gérez.');
    }

    // Les dates sont des jours calendaires (AAAA-MM-JJ) ; Abidjan est en UTC toute l'année.
    const today = new Date().toISOString().slice(0, 10);
    if (new Date(dto.checkInDate).toISOString().slice(0, 10) < today) {
      throw new BadRequestException('La date d\'arrivée ne peut pas être dans le passé.');
    }

    // L'hôte doit pouvoir joindre le voyageur : c'est l'objet même de la demande.
    const guestPhone = dto.phoneNumber || user.phone || null;
    if (!guestPhone) {
      throw new BadRequestException('Indiquez un numéro de téléphone pour que l\'hôte puisse vous contacter.');
    }

    const nightsCount = Math.round(
      (Date.parse(dto.checkOutDate) - Date.parse(dto.checkInDate)) / (1000 * 3600 * 24),
    );

    if (nightsCount < property.minStayNights) {
      throw new BadRequestException(`Ce bien nécessite un séjour minimum de ${property.minStayNights} nuit(s).`);
    }

    if (dto.guestsCount > property.maxGuests) {
      throw new BadRequestException(`Ce bien accueille au maximum ${property.maxGuests} voyageur(s).`);
    }

    if (await this.propertiesService.hasOverlappingBooking(property.id, dto.checkInDate, dto.checkOutDate)) {
      throw new BadRequestException('Ce bien n\'est plus disponible sur les dates sélectionnées.');
    }

    const duplicate = await bookingRepo
      .createQueryBuilder('b')
      .where('b.propertyId = :propertyId', { propertyId: property.id })
      .andWhere('b.guestUserId = :guestUserId', { guestUserId: user.id })
      .andWhere('b.status = :pending', { pending: BookingStatus.PENDING })
      .andWhere('b.checkInDate < :checkOutDate', { checkOutDate: dto.checkOutDate })
      .andWhere('b.checkOutDate > :checkInDate', { checkInDate: dto.checkInDate })
      .getOne();
    if (duplicate) {
      throw new BadRequestException('Vous avez déjà une demande en attente pour ce bien sur ces dates.');
    }

    // Montant indicatif, figé au moment de la demande ; il se règle directement avec l'hôte.
    const pricePerNightSnapshot = property.pricePerNightCfa;
    const cleaningFeeSnapshot = property.cleaningFeeCfa;
    const totalAmountCfa = pricePerNightSnapshot * nightsCount + cleaningFeeSnapshot;

    const booking = await bookingRepo.save(
      bookingRepo.create({
        clientId: dto.clientId || null,
        propertyId: property.id,
        guestUserId: user.id,
        guestPhone,
        checkInDate: dto.checkInDate,
        checkOutDate: dto.checkOutDate,
        guestsCount: dto.guestsCount,
        nightsCount,
        pricePerNightSnapshot,
        cleaningFeeSnapshot,
        totalAmountCfa,
        status: BookingStatus.PENDING,
      }),
    );
    booking.property = property;
    booking.guestUser = user;

    await this.auditService.log({
      action: 'BOOKING_REQUESTED',
      entityName: 'Booking',
      entityId: booking.id,
      userId: user.id,
      userRole: user.role,
      ipAddress,
      details: { propertyId: property.id, checkInDate: dto.checkInDate, checkOutDate: dto.checkOutDate },
    });

    const host = this.hostContact(property);
    await this.notifyHosts(
      property,
      'Nouvelle demande de réservation',
      `${user.fullName} souhaite réserver « ${property.title} » du ${dto.checkInDate} au ${dto.checkOutDate}. Acceptez ou refusez la demande, et contactez le voyageur au ${guestPhone}.`,
      'info',
      '/proprietaire/annonces',
    );
    if (host.email) {
      await this.emailService.sendBookingRequestEmail(host.email, host.name, property.title, booking, {
        fullName: user.fullName,
        phone: guestPhone,
        email: user.email,
      });
    }

    return this.formatBookingResponse(booking, user);
  }

  async findById(id: string, user: any) {
    const booking = await this.getVisibleBooking(id, user);
    return this.formatBookingResponse(booking, user);
  }

  async listForGuest(user: any) {
    const bookings = await this.baseQuery()
      .where('b.guestUserId = :userId', { userId: user.id })
      .orderBy('b.createdAt', 'DESC')
      .getMany();

    return bookings.map((b) => this.formatBookingResponse(b, user));
  }

  async listForOwner(user: any) {
    const query = this.baseQuery();

    if (user.role === UserRole.AGENCY_STAFF && user.organizationId) {
      query.where('property.organizationId = :orgId', { orgId: user.organizationId });
    } else {
      query.where('property.ownerId = :ownerId', { ownerId: user.id });
    }

    const bookings = await query.orderBy('b.createdAt', 'DESC').getMany();
    return bookings.map((b) => this.formatBookingResponse(b, user));
  }

  async updateStatus(id: string, dto: UpdateBookingStatusDto, user: any) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const booking = await this.getVisibleBooking(id, user);

    // Le droit de changer le statut dépend du lien avec CETTE réservation, pas du seul rôle du compte :
    // un compte propriétaire qui réserve le bien d'un autre n'y est qu'un voyageur, et un voyageur
    // ne peut qu'annuler (accepter, refuser ou terminer revient à l'hôte du bien).
    const isAdmin = user.role === UserRole.ADMIN;
    const isHost = !!booking.property && this.isHost(booking.property, user);
    if (!isAdmin && !isHost && dto.status !== BookingStatus.CANCELLED) {
      throw new ForbiddenException('Seul l\'hôte du bien peut effectuer ce changement de statut.');
    }
    const effectiveRole = isAdmin || isHost ? user.role : UserRole.TRAVELER;

    const check = isValidBookingStatusTransition(booking.status, dto.status, effectiveRole);
    if (!check.valid) {
      throw new BadRequestException(check.reason);
    }

    if (dto.status === BookingStatus.CONFIRMED) {
      await this.acceptRequest(booking);
    } else {
      const cancellationReason = dto.cancellationReason || booking.cancellationReason || null;
      await bookingRepo.update({ id: booking.id }, { status: dto.status, cancellationReason });
      booking.status = dto.status;
      booking.cancellationReason = cancellationReason;
    }

    await this.auditService.log({
      action: 'BOOKING_STATUS_UPDATED',
      entityName: 'Booking',
      entityId: booking.id,
      userId: user.id,
      userRole: user.role,
      details: { newStatus: dto.status },
    });

    await this.notifyStatusChange(booking, isHost || isAdmin);

    return this.formatBookingResponse(booking, user);
  }

  /**
   * L'hôte accepte une demande : les dates sont attribuées, et les autres demandes en attente
   * sur les mêmes dates sont refusées. Le bien est verrouillé le temps de l'opération pour que
   * deux acceptations simultanées ne puissent pas se chevaucher.
   */
  private async acceptRequest(booking: Booking) {
    const declined = await this.dataSource.transaction(async (manager) => {
      await manager.getRepository(Property).findOne({
        where: { id: booking.propertyId },
        select: ['id'],
        lock: { mode: 'pessimistic_write' },
      });

      const taken = await this.propertiesService.hasOverlappingBooking(
        booking.propertyId,
        booking.checkInDate,
        booking.checkOutDate,
        booking.id,
        manager,
      );
      if (taken) {
        throw new BadRequestException('Ces dates sont déjà attribuées à une autre réservation confirmée.');
      }

      const repo = manager.getRepository(Booking);
      await repo.update({ id: booking.id }, { status: BookingStatus.CONFIRMED, cancellationReason: null });

      const others = await repo
        .createQueryBuilder('b')
        .where('b.propertyId = :propertyId', { propertyId: booking.propertyId })
        .andWhere('b.id != :id', { id: booking.id })
        .andWhere('b.status = :pending', { pending: BookingStatus.PENDING })
        .andWhere('b.checkInDate < :checkOutDate', { checkOutDate: booking.checkOutDate })
        .andWhere('b.checkOutDate > :checkInDate', { checkInDate: booking.checkInDate })
        .getMany();

      if (others.length > 0) {
        await repo.update(
          { id: In(others.map((o) => o.id)) },
          { status: BookingStatus.REJECTED, cancellationReason: DATES_TAKEN_REASON },
        );
      }
      return others;
    });

    booking.status = BookingStatus.CONFIRMED;
    booking.cancellationReason = null;

    const title = booking.property?.title || 'ce bien';
    for (const other of declined) {
      await this.notify(
        other.guestUserId,
        'Demande de réservation refusée',
        `Votre demande pour « ${title} » du ${other.checkInDate} au ${other.checkOutDate} n'a pas été retenue : les dates ont été attribuées à une autre réservation.`,
        'warning',
        '/mes-reservations',
      );
    }
  }

  /** Prévient l'autre partie d'un changement de statut (notification, et e-mail au voyageur pour la réponse de l'hôte). */
  private async notifyStatusChange(booking: Booking, changedByHost: boolean) {
    const title = booking.property?.title || 'ce bien';
    const dates = `du ${booking.checkInDate} au ${booking.checkOutDate}`;

    if (!changedByHost) {
      if (booking.property) {
        await this.notifyHosts(
          booking.property,
          'Réservation annulée par le voyageur',
          `La réservation de « ${title} » ${dates} a été annulée par le voyageur.`,
          'warning',
          '/proprietaire/annonces',
        );
      }
      return;
    }

    const host = booking.property ? this.hostContact(booking.property) : null;
    const hostLine = host?.phone ? ` Contactez l'hôte au ${host.phone} pour organiser votre arrivée et le règlement.` : '';
    const messages: Partial<Record<BookingStatus, { title: string; content: string; type: string }>> = {
      [BookingStatus.CONFIRMED]: {
        title: 'Demande de réservation acceptée',
        content: `Votre demande pour « ${title} » ${dates} a été acceptée.${hostLine}`,
        type: 'success',
      },
      [BookingStatus.REJECTED]: {
        title: 'Demande de réservation refusée',
        content: `Votre demande pour « ${title} » ${dates} a été refusée par l'hôte.`,
        type: 'warning',
      },
      [BookingStatus.CANCELLED]: {
        title: 'Réservation annulée par l\'hôte',
        content: `Votre réservation de « ${title} » ${dates} a été annulée par l'hôte.`,
        type: 'warning',
      },
    };

    const message = messages[booking.status];
    if (!message) return;

    await this.notify(booking.guestUserId, message.title, message.content, message.type, '/mes-reservations');
    if (booking.guestUser?.email && booking.status !== BookingStatus.CANCELLED) {
      await this.emailService.sendBookingDecisionEmail(
        booking.guestUser.email,
        booking.guestUser.fullName,
        title,
        booking,
        booking.status === BookingStatus.CONFIRMED,
        host,
      );
    }
  }

  /** Prévient tous ceux qui gèrent le bien : son propriétaire et, pour un bien d'agence, les membres de l'agence. */
  private async notifyHosts(
    property: Pick<Property, 'ownerId' | 'organizationId'>,
    title: string,
    content: string,
    type: string,
    link: string,
  ) {
    const recipients = new Set<string>([property.ownerId]);
    if (property.organizationId) {
      try {
        const members = await this.dataSource.getRepository(User).find({
          where: { organizationId: property.organizationId },
          select: ['id'],
        });
        members.forEach((m) => recipients.add(m.id));
      } catch (err: any) {
        this.logger.error(`Membres de l'agence ${property.organizationId} introuvables : ${err.message}`);
      }
    }
    for (const userId of recipients) {
      await this.notify(userId, title, content, type, link);
    }
  }

  /** Une notification ne doit jamais faire échouer l'action de réservation elle-même. */
  private async notify(userId: string, title: string, content: string, type: string, link: string) {
    try {
      const repo = this.dataSource.getRepository(Notification);
      await repo.save(repo.create({ userId, title, content, type, link }));
    } catch (err: any) {
      this.logger.error(`Notification non enregistrée pour ${userId} : ${err.message}`);
    }
  }

  /**
   * Clôt les demandes restées sans réponse au-delà du délai, ou dont la date d'arrivée est passée.
   */
  @Cron(CronExpression.EVERY_HOUR)
  async expireUnansweredRequests(): Promise<number> {
    try {
      const result = await this.dataSource
        .getRepository(Booking)
        .createQueryBuilder()
        .update(Booking)
        .set({ status: BookingStatus.CANCELLED, cancellationReason: REQUEST_EXPIRED_REASON })
        .where('status = :status', { status: BookingStatus.PENDING })
        .andWhere('("createdAt" <= :expiryCutoff OR "checkInDate" < :today)', {
          expiryCutoff: getRequestExpiryCutoff(),
          today: new Date().toISOString().slice(0, 10),
        })
        .execute();

      const expired = result.affected || 0;
      if (expired > 0) {
        this.logger.log(`${expired} demande(s) de réservation expirée(s) sans réponse de l'hôte.`);
      }
      return expired;
    } catch (err: any) {
      this.logger.error(`Échec de l'expiration des demandes de réservation : ${err.message}`);
      return 0;
    }
  }

  /** L'utilisateur gère-t-il ce bien (propriétaire, ou membre de l'agence à laquelle il est rattaché) ? */
  private isHost(property: Pick<Property, 'ownerId' | 'organizationId'>, user: any): boolean {
    const isOwner = property.ownerId === user.id;
    const isSameAgency =
      user.role === UserRole.AGENCY_STAFF && !!user.organizationId && property.organizationId === user.organizationId;
    return isOwner || isSameAgency;
  }

  /** Coordonnées de l'hôte communiquées au voyageur : celles de l'agence si le bien en dépend, sinon du propriétaire. */
  private hostContact(property: Property): { name: string; phone: string | null; email: string | null } {
    const org = property.organization;
    const owner = property.owner;
    return {
      name: org?.name || owner?.fullName || 'Hôte',
      phone: org?.contactPhone || owner?.phone || null,
      email: org?.contactEmail || owner?.email || null,
    };
  }

  private baseQuery() {
    return this.dataSource
      .getRepository(Booking)
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.guestUser', 'guestUser')
      .leftJoinAndSelect('b.property', 'property')
      .leftJoinAndSelect('property.photos', 'photos')
      .leftJoinAndSelect('property.owner', 'owner')
      .leftJoinAndSelect('property.organization', 'organization');
  }

  async getVisibleBooking(id: string, user: any): Promise<Booking> {
    const booking = await this.baseQuery().where('b.id = :id', { id }).getOne();

    if (!booking) {
      throw new NotFoundException('Réservation introuvable.');
    }

    const isGuest = booking.guestUserId === user.id;
    const isHost = !!booking.property && this.isHost(booking.property, user);
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isGuest && !isHost && !isAdmin) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à consulter cette réservation.');
    }

    return booking;
  }

  /**
   * Tant que la demande est en cours ou le séjour confirmé, chacun voit les coordonnées de l'autre :
   * le voyageur celles de l'hôte, l'hôte (ou l'administrateur) celles du voyageur.
   */
  private formatBookingResponse(booking: Booking, viewer: any) {
    const contactsVisible = CONTACT_VISIBLE_STATUSES.includes(booking.status);
    const viewerIsHost =
      viewer?.role === UserRole.ADMIN || (!!booking.property && !!viewer && this.isHost(booking.property, viewer));

    return {
      id: booking.id,
      clientId: booking.clientId,
      propertyId: booking.propertyId,
      property: booking.property
        ? {
            id: booking.property.id,
            title: booking.property.title,
            commune: booking.property.commune,
            coverPhotoUrl: booking.property.photos?.[0]?.url,
          }
        : undefined,
      guestUserId: booking.guestUserId,
      host: contactsVisible && booking.property ? this.hostContact(booking.property) : null,
      guest:
        contactsVisible && viewerIsHost
          ? {
              fullName: booking.guestUser?.fullName || null,
              phone: booking.guestPhone || booking.guestUser?.phone || null,
              email: booking.guestUser?.email || null,
            }
          : null,
      checkInDate: booking.checkInDate,
      checkOutDate: booking.checkOutDate,
      guestsCount: booking.guestsCount,
      nightsCount: booking.nightsCount,
      pricePerNightSnapshot: booking.pricePerNightSnapshot,
      cleaningFeeSnapshot: booking.cleaningFeeSnapshot,
      totalAmountCfa: booking.totalAmountCfa,
      status: booking.status,
      cancellationReason: booking.cancellationReason,
      createdAt: booking.createdAt.toISOString(),
      updatedAt: booking.updatedAt.toISOString(),
    };
  }
}
