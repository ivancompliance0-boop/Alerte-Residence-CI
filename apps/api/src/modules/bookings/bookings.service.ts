import { Injectable, NotFoundException, ForbiddenException, BadRequestException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Booking, Property } from '../../database/entities';
import {
  CreateBookingDto,
  UpdateBookingStatusDto,
  BookingStatus,
  UserRole,
  isValidBookingStatusTransition,
} from '@alerte-residence/shared';
import { PropertiesService } from '../properties/properties.service';
import { PaymentsService } from '../payments/payments.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class BookingsService {
  constructor(
    private dataSource: DataSource,
    private propertiesService: PropertiesService,
    private paymentsService: PaymentsService,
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

    this.paymentsService.assertPaymentsAvailable();

    const property = await propertyRepo.findOne({ where: { id: dto.propertyId } });
    if (!property) {
      throw new NotFoundException('Annonce introuvable.');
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

    const isAvailable = !(await this.propertiesService.hasOverlappingBooking(
      property.id,
      dto.checkInDate,
      dto.checkOutDate,
    ));
    if (!isAvailable) {
      throw new BadRequestException('Ce bien n\'est plus disponible sur les dates sélectionnées.');
    }

    // Prix figés au moment de la réservation
    const pricePerNightSnapshot = property.pricePerNightCfa;
    const cleaningFeeSnapshot = property.cleaningFeeCfa;
    const totalAmountCfa = pricePerNightSnapshot * nightsCount + cleaningFeeSnapshot;

    const booking = await bookingRepo.save(
      bookingRepo.create({
        clientId: dto.clientId || null,
        propertyId: property.id,
        guestUserId: user.id,
        checkInDate: dto.checkInDate,
        checkOutDate: dto.checkOutDate,
        guestsCount: dto.guestsCount,
        nightsCount,
        pricePerNightSnapshot,
        cleaningFeeSnapshot,
        totalAmountCfa,
        status: BookingStatus.PENDING_PAYMENT,
      }),
    );

    await this.auditService.log({
      action: 'BOOKING_CREATED',
      entityName: 'Booking',
      entityId: booking.id,
      userId: user.id,
      userRole: user.role,
      ipAddress,
      details: { propertyId: property.id, checkInDate: dto.checkInDate, checkOutDate: dto.checkOutDate },
    });

    const checkout = await this.paymentsService.createBookingCheckout(booking, dto.paymentMethod, dto.phoneNumber, user);

    return {
      ...(await this.formatBookingResponse(booking)),
      paymentUrl: checkout.paymentUrl,
      transactionReference: checkout.transactionReference,
    };
  }

  async findById(id: string, user: any) {
    const booking = await this.getVisibleBooking(id, user);
    return this.formatBookingResponse(booking);
  }

  async listForGuest(user: any) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const bookings = await bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'property')
      .leftJoinAndSelect('property.photos', 'photos')
      .where('b.guestUserId = :userId', { userId: user.id })
      .orderBy('b.createdAt', 'DESC')
      .getMany();

    return Promise.all(bookings.map((b) => this.formatBookingResponse(b)));
  }

  async listForOwner(user: any) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const query = bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'property')
      .leftJoinAndSelect('property.photos', 'photos');

    if (user.role === UserRole.AGENCY_STAFF && user.organizationId) {
      query.where('property.organizationId = :orgId', { orgId: user.organizationId });
    } else {
      query.where('property.ownerId = :ownerId', { ownerId: user.id });
    }

    query.orderBy('b.createdAt', 'DESC');
    const bookings = await query.getMany();
    return Promise.all(bookings.map((b) => this.formatBookingResponse(b)));
  }

  async updateStatus(id: string, dto: UpdateBookingStatusDto, user: any) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const booking = await this.getVisibleBooking(id, user);

    const check = isValidBookingStatusTransition(booking.status, dto.status, user.role);
    if (!check.valid) {
      throw new BadRequestException(check.reason);
    }

    booking.status = dto.status;
    if (dto.cancellationReason) {
      booking.cancellationReason = dto.cancellationReason;
    }
    await bookingRepo.save(booking);

    await this.auditService.log({
      action: 'BOOKING_STATUS_UPDATED',
      entityName: 'Booking',
      entityId: booking.id,
      userId: user.id,
      userRole: user.role,
      details: { newStatus: dto.status },
    });

    return this.formatBookingResponse(booking);
  }

  async getVisibleBooking(id: string, user: any): Promise<Booking> {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const booking = await bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'property')
      .leftJoinAndSelect('property.photos', 'photos')
      .where('b.id = :id', { id })
      .getOne();

    if (!booking) {
      throw new NotFoundException('Réservation introuvable.');
    }

    const isGuest = booking.guestUserId === user.id;
    const isOwner = booking.property?.ownerId === user.id;
    const isSameAgency = user.role === UserRole.AGENCY_STAFF && user.organizationId && booking.property?.organizationId === user.organizationId;
    const isAdmin = user.role === UserRole.ADMIN;

    if (!isGuest && !isOwner && !isSameAgency && !isAdmin) {
      throw new ForbiddenException('Vous n\'êtes pas autorisé à consulter cette réservation.');
    }

    return booking;
  }

  private async formatBookingResponse(booking: Booking) {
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
