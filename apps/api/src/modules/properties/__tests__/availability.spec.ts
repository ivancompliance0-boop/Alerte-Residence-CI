import { describe, it, expect, vi, afterEach } from 'vitest';
import { BookingStatus } from '@alerte-residence/shared';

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
import { getRequestExpiryCutoff, getRequestExpiryHours } from '../../../common/services/booking-request';

describe('Délai de réponse à une demande de réservation', () => {
  afterEach(() => {
    delete process.env.BOOKING_REQUEST_EXPIRY_HOURS;
  });

  it('vaut 48 heures par défaut et se règle par BOOKING_REQUEST_EXPIRY_HOURS', () => {
    const now = new Date('2027-01-03T12:00:00Z');
    expect(getRequestExpiryHours()).toBe(48);
    expect(getRequestExpiryCutoff(now).toISOString()).toBe('2027-01-01T12:00:00.000Z');

    process.env.BOOKING_REQUEST_EXPIRY_HOURS = '24';
    expect(getRequestExpiryCutoff(now).toISOString()).toBe('2027-01-02T12:00:00.000Z');
  });

  it('ignore une valeur invalide', () => {
    process.env.BOOKING_REQUEST_EXPIRY_HOURS = '-5';
    expect(getRequestExpiryHours()).toBe(48);
    process.env.BOOKING_REQUEST_EXPIRY_HOURS = 'abc';
    expect(getRequestExpiryHours()).toBe(48);
  });
});

describe('PropertiesService.hasOverlappingBooking', () => {
  function build() {
    const qb: any = { where: vi.fn(() => qb), andWhere: vi.fn(() => qb), getOne: vi.fn().mockResolvedValue(null) };
    const service = new PropertiesService(
      { getRepository: () => ({ createQueryBuilder: () => qb }) } as any,
      {} as any,
      {} as any,
      {} as any,
      {} as any,
    );
    return { service, qb };
  }

  it('ne tient compte que des réservations confirmées : une demande en attente ne bloque pas le calendrier', async () => {
    const { service, qb } = build();
    expect(await service.hasOverlappingBooking('prop-1', '2027-06-01', '2027-06-05')).toBe(false);

    const clauses = qb.andWhere.mock.calls.map((c: any[]) => c[0]);
    expect(qb.andWhere).toHaveBeenCalledWith('b.status = :confirmed', { confirmed: BookingStatus.CONFIRMED });
    expect(clauses.join(' ')).not.toContain('pending');
  });

  it('peut ignorer la réservation en cours d\'acceptation', async () => {
    const { service, qb } = build();
    await service.hasOverlappingBooking('prop-1', '2027-06-01', '2027-06-05', 'booking-1');
    expect(qb.andWhere).toHaveBeenCalledWith('b.id != :excludeBookingId', { excludeBookingId: 'booking-1' });
  });
});
