import { describe, it, expect, vi } from 'vitest';
import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { BookingStatus, PropertyStatus, UserRole } from '@alerte-residence/shared';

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

import { BookingsService } from '../bookings.service';
import { REQUEST_EXPIRED_REASON, DATES_TAKEN_REASON } from '../../../common/services/booking-request';

const OWNER = { id: 'host-1', role: UserRole.OWNER, organizationId: null, fullName: 'Jean Hôte', phone: '0703030303', email: 'hote@example.ci' };
const TRAVELER = { id: 'guest-1', role: UserRole.TRAVELER, organizationId: null, fullName: 'Fatou Voyageuse', phone: '0704040404', email: 'fatou@example.ci' };
const PROPERTY: any = {
  id: 'prop-1',
  title: 'Studio Cocody',
  ownerId: OWNER.id,
  owner: OWNER,
  organizationId: null,
  organization: null,
  status: PropertyStatus.PUBLISHED,
  minStayNights: 1,
  maxGuests: 4,
  pricePerNightCfa: 25000,
  cleaningFeeCfa: 4000,
};
const AGENCY_PROPERTY: any = {
  ...PROPERTY,
  organizationId: 'org-1',
  organization: { id: 'org-1', name: 'Riviera Conciergerie', contactPhone: '+2250701020304', contactEmail: 'contact@riviera.ci' },
};

function futureDate(daysFromNow: number): string {
  return new Date(Date.now() + daysFromNow * 24 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Constructeur de requêtes factice : chaînable, renvoie les résultats fournis. */
function fakeQuery(results: { getOne?: any; getMany?: any[]; affected?: number } = {}) {
  const qb: any = {};
  for (const m of ['where', 'andWhere', 'orderBy', 'leftJoinAndSelect', 'update']) qb[m] = vi.fn(() => qb);
  qb.set = vi.fn(() => qb);
  qb.getOne = vi.fn().mockResolvedValue(results.getOne ?? null);
  qb.getMany = vi.fn().mockResolvedValue(results.getMany ?? []);
  qb.execute = vi.fn().mockResolvedValue({ affected: results.affected ?? 0 });
  return qb;
}

function buildService(options: {
  property?: any;
  booking?: any;
  duplicate?: any;
  overlap?: boolean;
  otherPending?: any[];
  expiredCount?: number;
  agencyMembers?: { id: string }[];
} = {}) {
  const notifications: any[] = [];
  const bookingQuery = fakeQuery({ getOne: options.duplicate, getMany: options.otherPending, affected: options.expiredCount });
  const bookingRepo = {
    findOne: vi.fn().mockResolvedValue(null),
    create: (e: any) => e,
    save: vi.fn(async (e: any) => ({ id: 'booking-1', createdAt: new Date(), updatedAt: new Date(), cancellationReason: null, ...e })),
    update: vi.fn().mockResolvedValue({ affected: 1 }),
    createQueryBuilder: () => bookingQuery,
  };
  const propertyRepo = { findOne: vi.fn().mockResolvedValue(options.property ?? null) };
  const notificationRepo = { create: (e: any) => e, save: vi.fn(async (e: any) => notifications.push(e)) };
  const userRepo = { find: vi.fn().mockResolvedValue(options.agencyMembers ?? []) };
  const getRepository = (entity: any) =>
    entity.name === 'Property'
      ? propertyRepo
      : entity.name === 'Notification'
        ? notificationRepo
        : entity.name === 'User'
          ? userRepo
          : bookingRepo;
  const dataSource = { getRepository, transaction: vi.fn(async (cb: any) => cb({ getRepository })) };

  const hasOverlappingBooking = vi.fn().mockResolvedValue(options.overlap ?? false);
  const email = { sendBookingRequestEmail: vi.fn(), sendBookingDecisionEmail: vi.fn() };
  const service = new BookingsService(dataSource as any, { hasOverlappingBooking } as any, email as any, { log: vi.fn() } as any);
  if (options.booking) {
    vi.spyOn(service, 'getVisibleBooking').mockResolvedValue(options.booking);
  }
  return { service, bookingRepo, propertyRepo, bookingQuery, notifications, email, hasOverlappingBooking, dataSource };
}

function request(overrides: any = {}) {
  return {
    id: 'booking-1',
    guestUserId: TRAVELER.id,
    guestUser: TRAVELER,
    guestPhone: '0705050505',
    propertyId: PROPERTY.id,
    property: PROPERTY,
    checkInDate: futureDate(10),
    checkOutDate: futureDate(12),
    status: BookingStatus.PENDING,
    cancellationReason: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as any;
}

const dto = (overrides: any = {}) => ({
  propertyId: PROPERTY.id,
  checkInDate: futureDate(10),
  checkOutDate: futureDate(12),
  guestsCount: 2,
  ...overrides,
});

describe('BookingsService.create — demande de réservation sans paiement', () => {
  it('crée une demande en attente, sans aucun paiement, et prévient l\'hôte avec les coordonnées du voyageur', async () => {
    const { service, notifications, email } = buildService({ property: PROPERTY });
    const res: any = await service.create(dto({ phoneNumber: '0705050505' }), TRAVELER);

    expect(res.status).toBe(BookingStatus.PENDING);
    expect(res.totalAmountCfa).toBe(2 * 25000 + 4000);
    expect(res.paymentUrl).toBeUndefined();
    expect(res.transactionReference).toBeUndefined();

    expect(notifications).toHaveLength(1);
    expect(notifications[0].userId).toBe(OWNER.id);
    expect(notifications[0].content).toContain('0705050505');
    expect(email.sendBookingRequestEmail).toHaveBeenCalledWith(
      OWNER.email,
      OWNER.fullName,
      PROPERTY.title,
      expect.anything(),
      { fullName: TRAVELER.fullName, phone: '0705050505', email: TRAVELER.email },
    );
  });

  it('donne au voyageur les coordonnées de l\'hôte, sans lui renvoyer les siennes comme « voyageur »', async () => {
    const { service } = buildService({ property: PROPERTY });
    const res: any = await service.create(dto(), TRAVELER);
    expect(res.host).toEqual({ name: OWNER.fullName, phone: OWNER.phone, email: OWNER.email });
    expect(res.guest).toBeNull();
  });

  it('donne les coordonnées de l\'agence quand le bien dépend d\'une agence', async () => {
    const { service } = buildService({ property: AGENCY_PROPERTY });
    const res: any = await service.create(dto(), TRAVELER);
    expect(res.host).toEqual({ name: 'Riviera Conciergerie', phone: '+2250701020304', email: 'contact@riviera.ci' });
  });

  it('prévient tous les membres de l\'agence pour un bien d\'agence', async () => {
    const { service, notifications } = buildService({
      property: AGENCY_PROPERTY,
      agencyMembers: [{ id: OWNER.id }, { id: 'staff-1' }, { id: 'staff-2' }],
    });
    await service.create(dto(), TRAVELER);
    expect(notifications.map((n) => n.userId).sort()).toEqual([OWNER.id, 'staff-1', 'staff-2'].sort());
  });

  it('exige un numéro de téléphone pour que l\'hôte puisse joindre le voyageur', async () => {
    const { service, bookingRepo } = buildService({ property: PROPERTY });
    await expect(service.create(dto(), { ...TRAVELER, phone: null })).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it('refuse des dates déjà attribuées à une réservation confirmée', async () => {
    const { service, bookingRepo } = buildService({ property: PROPERTY, overlap: true });
    await expect(service.create(dto(), TRAVELER)).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it('refuse une deuxième demande du même voyageur sur les mêmes dates', async () => {
    const { service, bookingRepo } = buildService({ property: PROPERTY, duplicate: { id: 'booking-0' } });
    await expect(service.create(dto(), TRAVELER)).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it.each([PropertyStatus.DRAFT, PropertyStatus.SUSPENDED])('refuse une annonce au statut %s', async (status) => {
    const { service, bookingRepo } = buildService({ property: { ...PROPERTY, status } });
    await expect(service.create(dto(), TRAVELER)).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it('refuse une date d\'arrivée passée', async () => {
    const { service, bookingRepo } = buildService({ property: PROPERTY });
    await expect(
      service.create(dto({ checkInDate: '2020-01-01', checkOutDate: '2020-01-03' }), TRAVELER),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it('accepte une arrivée le jour même', async () => {
    const { service } = buildService({ property: PROPERTY });
    const res = await service.create(dto({ checkInDate: futureDate(0), checkOutDate: futureDate(1) }), TRAVELER);
    expect(res.status).toBe(BookingStatus.PENDING);
  });

  it('refuse que le propriétaire réserve son propre bien', async () => {
    const { service, bookingRepo } = buildService({ property: PROPERTY });
    await expect(service.create(dto(), OWNER)).rejects.toBeInstanceOf(ForbiddenException);
    expect(bookingRepo.save).not.toHaveBeenCalled();
  });

  it('refuse qu\'un membre de l\'agence réserve un bien de son agence', async () => {
    const agencyMember = { ...TRAVELER, id: 'staff-1', role: UserRole.AGENCY_STAFF, organizationId: 'org-1' };
    const { service } = buildService({ property: AGENCY_PROPERTY });
    await expect(service.create(dto(), agencyMember)).rejects.toBeInstanceOf(ForbiddenException);
  });
});

describe('BookingsService.updateStatus — l\'hôte répond, le voyageur ne peut qu\'annuler', () => {
  it('refuse qu\'un compte propriétaire accepte sa propre demande chez un autre hôte', async () => {
    const guestWithOwnerRole = { ...TRAVELER, role: UserRole.OWNER };
    const { service, bookingRepo, dataSource } = buildService({ booking: request() });

    await expect(
      service.updateStatus('booking-1', { status: BookingStatus.CONFIRMED }, guestWithOwnerRole),
    ).rejects.toBeInstanceOf(ForbiddenException);
    expect(bookingRepo.update).not.toHaveBeenCalled();
    expect(dataSource.transaction).not.toHaveBeenCalled();
  });

  it('refuse qu\'un membre d\'une autre agence, simple voyageur ici, termine la réservation', async () => {
    const guest = { ...TRAVELER, role: UserRole.AGENCY_STAFF, organizationId: 'other-org' };
    const { service } = buildService({ booking: request({ status: BookingStatus.CONFIRMED }) });
    await expect(
      service.updateStatus('booking-1', { status: BookingStatus.COMPLETED }, guest),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  it('laisse le voyageur annuler sa demande et prévient l\'hôte', async () => {
    const { service, notifications } = buildService({ booking: request() });
    const res = await service.updateStatus('booking-1', { status: BookingStatus.CANCELLED }, TRAVELER);
    expect(res.status).toBe(BookingStatus.CANCELLED);
    expect(notifications.map((n) => n.userId)).toEqual([OWNER.id]);
  });

  it('l\'hôte accepte : la demande est confirmée et le voyageur reçoit les coordonnées de l\'hôte', async () => {
    const { service, notifications, email, hasOverlappingBooking } = buildService({ booking: request() });
    const res: any = await service.updateStatus('booking-1', { status: BookingStatus.CONFIRMED }, OWNER);

    expect(res.status).toBe(BookingStatus.CONFIRMED);
    expect(res.guest).toEqual({ fullName: TRAVELER.fullName, phone: '0705050505', email: TRAVELER.email });
    expect(hasOverlappingBooking).toHaveBeenCalledWith(PROPERTY.id, expect.any(String), expect.any(String), 'booking-1', expect.anything());
    expect(notifications).toHaveLength(1);
    expect(notifications[0].userId).toBe(TRAVELER.id);
    expect(notifications[0].content).toContain(OWNER.phone);
    expect(email.sendBookingDecisionEmail).toHaveBeenCalledWith(
      TRAVELER.email, TRAVELER.fullName, PROPERTY.title, expect.anything(), true,
      { name: OWNER.fullName, phone: OWNER.phone, email: OWNER.email },
    );
  });

  it('l\'hôte ne peut pas accepter deux demandes sur les mêmes dates', async () => {
    const booking = request();
    const { service, bookingRepo } = buildService({ booking, overlap: true });
    await expect(
      service.updateStatus('booking-1', { status: BookingStatus.CONFIRMED }, OWNER),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(bookingRepo.update).not.toHaveBeenCalled();
    expect(booking.status).toBe(BookingStatus.PENDING);
  });

  it('accepter une demande refuse les autres demandes en attente sur les mêmes dates et prévient ces voyageurs', async () => {
    const other = { id: 'booking-2', guestUserId: 'guest-2', checkInDate: futureDate(11), checkOutDate: futureDate(13) };
    const { service, bookingRepo, notifications } = buildService({ booking: request(), otherPending: [other] });
    await service.updateStatus('booking-1', { status: BookingStatus.CONFIRMED }, OWNER);

    const rejection = bookingRepo.update.mock.calls.find((c: any[]) => c[1].status === BookingStatus.REJECTED);
    expect(rejection?.[1]).toEqual({ status: BookingStatus.REJECTED, cancellationReason: DATES_TAKEN_REASON });
    expect(notifications.map((n) => n.userId).sort()).toEqual(['guest-1', 'guest-2']);
  });

  it('l\'hôte refuse : le voyageur est prévenu et ne voit plus de coordonnées', async () => {
    const { service, notifications, email } = buildService({ booking: request() });
    const res: any = await service.updateStatus('booking-1', { status: BookingStatus.REJECTED }, OWNER);
    expect(res.status).toBe(BookingStatus.REJECTED);
    expect(res.host).toBeNull();
    expect(res.guest).toBeNull();
    expect(notifications[0].userId).toBe(TRAVELER.id);
    expect(email.sendBookingDecisionEmail.mock.calls[0][4]).toBe(false);
  });

  it('un membre de l\'agence du bien peut terminer le séjour', async () => {
    const agencyMember = { id: 'staff-1', role: UserRole.AGENCY_STAFF, organizationId: 'org-1' };
    const { service } = buildService({ booking: request({ status: BookingStatus.CONFIRMED, property: AGENCY_PROPERTY }) });
    const res = await service.updateStatus('booking-1', { status: BookingStatus.COMPLETED }, agencyMember);
    expect(res.status).toBe(BookingStatus.COMPLETED);
  });
});

describe('BookingsService.expireUnansweredRequests', () => {
  it('clôt les demandes sans réponse après le délai ou dont l\'arrivée est passée', async () => {
    const { service, bookingQuery } = buildService({ expiredCount: 2 });
    const before = Date.now();
    expect(await service.expireUnansweredRequests()).toBe(2);

    expect(bookingQuery.set).toHaveBeenCalledWith({ status: BookingStatus.CANCELLED, cancellationReason: REQUEST_EXPIRED_REASON });
    expect(bookingQuery.where).toHaveBeenCalledWith('status = :status', { status: BookingStatus.PENDING });
    const params = bookingQuery.andWhere.mock.calls[0][1];
    expect(before - params.expiryCutoff.getTime()).toBeGreaterThanOrEqual(48 * 3600 * 1000 - 5);
    expect(params.today).toBe(new Date().toISOString().slice(0, 10));
  });
});
