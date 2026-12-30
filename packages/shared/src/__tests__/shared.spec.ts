import { describe, it, expect } from 'vitest';
import {
  BookingStatus,
  UserRole,
  isValidBookingStatusTransition,
  isWithinIvoryCoast,
  calculateHaversineDistanceMeters,
  findNearestCommune,
  CI_CITIES,
  CI_COMMUNES,
  communesOfCity,
  cityOfCommune,
  CreatePropertySchema,
  CreateBookingSchema,
  SearchPropertiesQuerySchema,
  PropertyType,
} from '../index';

describe('Shared Package Logic', () => {
  describe('Booking State Machine', () => {
    it('allows valid transitions according to workflow rules', () => {
      const res1 = isValidBookingStatusTransition(BookingStatus.PENDING, BookingStatus.CONFIRMED, UserRole.OWNER);
      expect(res1.valid).toBe(true);

      const res2 = isValidBookingStatusTransition(BookingStatus.CONFIRMED, BookingStatus.COMPLETED, UserRole.OWNER);
      expect(res2.valid).toBe(true);

      const res3 = isValidBookingStatusTransition(BookingStatus.PENDING, BookingStatus.CANCELLED, UserRole.TRAVELER);
      expect(res3.valid).toBe(true);
    });

    it('rejects invalid transitions or unauthorized roles', () => {
      const invalidTransition = isValidBookingStatusTransition(BookingStatus.PENDING, BookingStatus.COMPLETED, UserRole.OWNER);
      expect(invalidTransition.valid).toBe(false);

      const unauthorized = isValidBookingStatusTransition(BookingStatus.PENDING, BookingStatus.CONFIRMED, UserRole.TRAVELER);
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
      });
      expect(result.success).toBe(true);
    });

    it('checks calendar dates for bookings and searches, including leap years', () => {
      const booking = {
        propertyId: '11111111-1111-4111-8111-111111111111',
        checkOutDate: '2028-03-01',
        guestsCount: 1,
      };
      expect(CreateBookingSchema.safeParse({ ...booking, checkInDate: '2028-02-29' }).success).toBe(true);
      for (const date of ['2027-02-29', '2028-02-30', '02/11/2027']) {
        expect(CreateBookingSchema.safeParse({ ...booking, checkInDate: date }).success).toBe(false);
        expect(SearchPropertiesQuerySchema.safeParse({ checkOut: date }).success).toBe(false);
      }
      expect(SearchPropertiesQuerySchema.safeParse({ checkIn: '2028-03-01', checkOut: '2028-02-29' }).success).toBe(false);
      expect(SearchPropertiesQuerySchema.safeParse({ checkIn: '2028-02-29' }).success).toBe(true);
    });

    it('rejects a booking where checkout is before checkin', () => {
      const result = CreateBookingSchema.safeParse({
        propertyId: '11111111-1111-4111-8111-111111111111',
        checkInDate: '2026-10-05',
        checkOutDate: '2026-10-01',
        guestsCount: 2,
      });
      expect(result.success).toBe(false);
    });
  });

  describe('villes de Côte d\'Ivoire', () => {
    it('regroupe les communes d\'Abidjan sous une seule ville', () => {
      const abidjan = CI_CITIES.find((c) => c.name === 'Abidjan');
      expect(abidjan?.communes).toContain('Cocody');
      expect(abidjan?.communes).toContain('Bingerville');
      expect(abidjan?.communes).not.toContain('Bouaké');
    });

    it('ne classe aucune commune dans deux villes, et n\'en oublie aucune', () => {
      const all = CI_CITIES.flatMap((c) => c.communes);
      expect(new Set(all).size).toBe(all.length);
      expect(all.length).toBe(CI_COMMUNES.length);
    });

    it('retrouve les communes d\'une ville sans tenir compte de la casse', () => {
      expect(communesOfCity('abidjan').length).toBeGreaterThan(5);
      expect(communesOfCity('Bouaké')).toEqual(['Bouaké']);
      expect(communesOfCity('Man')).toEqual(['Man']);
    });

    it('retrouve la ville d\'une commune', () => {
      expect(cityOfCommune('Cocody')).toBe('Abidjan');
      expect(cityOfCommune('San-Pédro')).toBe('San-Pédro');
    });
  });
});
