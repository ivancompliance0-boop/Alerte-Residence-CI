import { describe, it, expect } from 'vitest';
import {
  BookingStatus,
  UserRole,
  isValidBookingStatusTransition,
  CreatePropertySchema,
  CreateBookingSchema,
  PropertyType,
  PaymentMethod,
} from '@alerte-residence/shared';

describe('API Core Logic Unit Tests', () => {
  it('enforces valid booking status progression', () => {
    // pending_payment -> confirmed (propriétaire, après paiement)
    expect(isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, UserRole.OWNER).valid).toBe(true);

    // confirmed -> completed (propriétaire, après le séjour)
    expect(isValidBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.COMPLETED, UserRole.OWNER).valid).toBe(true);

    // pending_payment -> cancelled (voyageur, annulation avant paiement)
    expect(isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CANCELLED, UserRole.TRAVELER).valid).toBe(true);
  });

  it('rejects illegal status jumps', () => {
    // Un voyageur ne peut pas confirmer directement une réservation
    const check = isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, UserRole.TRAVELER);
    expect(check.valid).toBe(false);
  });

  it('validates property creation DTO with Abidjan coordinates', () => {
    const validDto = {
      title: 'Studio moderne climatisé',
      description: 'Studio entièrement meublé, Wi-Fi haut débit, idéal séjour professionnel à Cocody.',
      type: PropertyType.STUDIO,
      commune: 'Cocody',
      location: {
        latitude: 5.3599,
        longitude: -3.9870,
      },
      pricePerNightCfa: 22000,
    };

    const parsed = CreatePropertySchema.safeParse(validDto);
    expect(parsed.success).toBe(true);
  });

  it('validates booking request DTO and rejects inverted dates', () => {
    const valid = CreateBookingSchema.safeParse({
      propertyId: '11111111-1111-4111-8111-111111111111',
      checkInDate: '2026-11-01',
      checkOutDate: '2026-11-04',
      guestsCount: 2,
      paymentMethod: PaymentMethod.MOCK,
    });
    expect(valid.success).toBe(true);

    const invalid = CreateBookingSchema.safeParse({
      propertyId: '11111111-1111-4111-8111-111111111111',
      checkInDate: '2026-11-04',
      checkOutDate: '2026-11-01',
      guestsCount: 2,
      paymentMethod: PaymentMethod.MOCK,
    });
    expect(invalid.success).toBe(false);
  });
});
