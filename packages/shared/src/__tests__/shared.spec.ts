import { describe, it, expect } from 'vitest';
import {
  BookingStatus,
  UserRole,
  isValidBookingStatusTransition,
  isWithinIvoryCoast,
  calculateHaversineDistanceMeters,
  findNearestCommune,
  CreatePropertySchema,
  CreateBookingSchema,
  PropertyType,
  PaymentMethod,
} from '../index';

describe('Shared Package Logic', () => {
  describe('Booking State Machine', () => {
    it('allows valid transitions according to workflow rules', () => {
      const res1 = isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, UserRole.OWNER);
      expect(res1.valid).toBe(true);

      const res2 = isValidBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.COMPLETED, UserRole.OWNER);
      expect(res2.valid).toBe(true);

      const res3 = isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CANCELLED, UserRole.TRAVELER);
      expect(res3.valid).toBe(true);
    });

    it('rejects invalid transitions or unauthorized roles', () => {
      const invalidTransition = isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.COMPLETED, UserRole.OWNER);
      expect(invalidTransition.valid).toBe(false);

      const unauthorized = isValidBookingStatusTransition(BookingStatus.PENDING_PAYMENT, BookingStatus.CONFIRMED, UserRole.TRAVELER);
      expect(unauthorized.valid).toBe(false);
    });

    it('treats completed, cancelled and rejected as terminal states', () => {
      expect(isValidBookingStatusTransition(BookingStatus.COMPLETED, BookingStatus.CONFIRMED, UserRole.ADMIN).valid).toBe(false);
      expect(isValidBookingStatusTransition(BookingStatus.CANCELLED, BookingStatus.CONFIRMED, UserRole.ADMIN).valid).toBe(false);
    });
  });

  describe('Geo Utilities', () => {
    it('accurately identifies points in Côte d\'Ivoire', () => {
      expect(isWithinIvoryCoast(5.3484, -4.0270)).toBe(true); // Abidjan
      expect(isWithinIvoryCoast(48.8566, 2.3522)).toBe(false); // Paris
    });

    it('calculates distance between points correctly', () => {
      // Distance Plateau to Cocody is ~5-6 km
      const distance = calculateHaversineDistanceMeters(
        { latitude: 5.3255, longitude: -4.0197 },
        { latitude: 5.3599, longitude: -3.9870 }
      );
      expect(distance).toBeGreaterThan(4000);
      expect(distance).toBeLessThan(7000);
    });

    it('finds nearest commune for coordinates', () => {
      const commune = findNearestCommune(5.3599, -3.9870);
      expect(commune).toBe('Cocody');
    });
  });

  describe('Zod Validation Schemas', () => {
    it('validates a valid property creation input', () => {
      const validData = {
        title: 'Appartement moderne vue lagune',
        description: 'Bel appartement 2 chambres climatisé au cœur de la Riviera avec Wi-Fi haut débit.',
        type: PropertyType.APPARTEMENT,
        commune: 'Cocody',
        location: {
          latitude: 5.3599,
          longitude: -3.9870,
        },
        pricePerNightCfa: 25000,
      };

      const result = CreatePropertySchema.safeParse(validData);
      expect(result.success).toBe(true);
    });

    it('rejects a property with out-of-bounds coordinates', () => {
      const invalidData = {
        title: 'Studio',
        description: 'Description trop courte mais suffisante ici',
        type: PropertyType.STUDIO,
        commune: 'Paris',
        location: {
          latitude: 48.8566,
          longitude: 2.3522,
        },
        pricePerNightCfa: 15000,
      };

      const result = CreatePropertySchema.safeParse(invalidData);
      expect(result.success).toBe(false);
    });

    it('validates a valid booking request', () => {
      const result = CreateBookingSchema.safeParse({
        propertyId: '11111111-1111-4111-8111-111111111111',
        checkInDate: '2026-10-01',
        checkOutDate: '2026-10-05',
        guestsCount: 2,
        paymentMethod: PaymentMethod.MOCK,
      });
      expect(result.success).toBe(true);
    });

    it('rejects a booking where checkout is before checkin', () => {
      const result = CreateBookingSchema.safeParse({
        propertyId: '11111111-1111-4111-8111-111111111111',
        checkInDate: '2026-10-05',
        checkOutDate: '2026-10-01',
        guestsCount: 2,
        paymentMethod: PaymentMethod.MOCK,
      });
      expect(result.success).toBe(false);
    });
  });
});
