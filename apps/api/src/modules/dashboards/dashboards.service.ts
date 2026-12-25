import { Injectable, ForbiddenException } from '@nestjs/common';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { Booking, Property } from '../../database/entities';
import { UserRole, BookingStatus, DashboardSummary } from '@alerte-residence/shared';

@Injectable()
export class DashboardsService {
  constructor(private dataSource: DataSource) {}

  /**
   * Restreint les biens au périmètre du demandeur. Seul l'admin peut cibler une agence arbitraire ;
   * un compte agence sans organisation n'a aucun périmètre légitime (sinon il verrait toute la plateforme).
   */
  private scopeToUser(query: SelectQueryBuilder<Property>, user: any, requestedOrgId?: string) {
    if (user.role === UserRole.ADMIN) {
      if (requestedOrgId) query.andWhere('p.organizationId = :orgId', { orgId: requestedOrgId });
      return;
    }
    if (user.role === UserRole.AGENCY_STAFF) {
      if (!user.organizationId) {
        throw new ForbiddenException('Aucune agence n\'est associée à ce compte.');
      }
      query.andWhere('p.organizationId = :orgId', { orgId: user.organizationId });
      return;
    }
    if (user.role === UserRole.OWNER) {
      query.andWhere('p.ownerId = :ownerId', { ownerId: user.id });
      return;
    }
    throw new ForbiddenException('Tableau de bord réservé aux propriétaires et agences.');
  }

  async getSummary(user: any, filters: { commune?: string; organizationId?: string }): Promise<DashboardSummary> {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const propertyRepo = this.dataSource.getRepository(Property);

    const propertyQuery = propertyRepo.createQueryBuilder('p');
    this.scopeToUser(propertyQuery, user, filters.organizationId);
    if (filters.commune) {
      propertyQuery.andWhere('LOWER(p.commune) = LOWER(:commune)', { commune: filters.commune });
    }
    const properties = await propertyQuery.getMany();
    const propertyIds = properties.map((p) => p.id);

    const totalProperties = properties.length;
    const publishedProperties = properties.filter((p) => p.status === 'published').length;

    if (propertyIds.length === 0) {
      return {
        totalProperties,
        publishedProperties,
        totalBookings: 0,
        confirmedBookings: 0,
        completedBookings: 0,
        cancelledBookings: 0,
        totalRevenueCfa: 0,
        occupancyRate: 0,
        byCommune: {},
        recentTrends: [],
      };
    }

    const bookings = await bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'p')
      .where('b.propertyId IN (:...propertyIds)', { propertyIds })
      .getMany();

    const totalBookings = bookings.length;
    const confirmedBookings = bookings.filter((b) => b.status === BookingStatus.CONFIRMED).length;
    const completedBookings = bookings.filter((b) => b.status === BookingStatus.COMPLETED).length;
    const cancelledBookings = bookings.filter((b) => b.status === BookingStatus.CANCELLED || b.status === BookingStatus.REJECTED).length;

    const revenueBookings = bookings.filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED);
    const totalRevenueCfa = revenueBookings.reduce((sum, b) => sum + b.totalAmountCfa, 0);

    // Taux d'occupation approximatif sur les 30 derniers jours (nuits réservées / nuits disponibles)
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
    const bookedNightsLast30Days = revenueBookings
      .filter((b) => new Date(b.checkInDate) >= thirtyDaysAgo)
      .reduce((sum, b) => sum + b.nightsCount, 0);
    const availableNights = totalProperties * 30;
    const occupancyRate = availableNights > 0 ? Math.round((bookedNightsLast30Days / availableNights) * 100) : 0;

    const byCommune: Record<string, number> = {};
    for (const b of bookings) {
      const c = b.property?.commune || 'Autre';
      byCommune[c] = (byCommune[c] || 0) + 1;
    }

    // Tendances sur les 7 derniers jours
    const recentTrends: { date: string; bookings: number; revenueCfa: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      const dayBookings = bookings.filter((b) => b.createdAt.toISOString().startsWith(dateStr));
      const dayRevenue = dayBookings
        .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
        .reduce((sum, b) => sum + b.totalAmountCfa, 0);

      recentTrends.push({
        date: dateStr,
        bookings: dayBookings.length,
        revenueCfa: dayRevenue,
      });
    }

    return {
      totalProperties,
      publishedProperties,
      totalBookings,
      confirmedBookings,
      completedBookings,
      cancelledBookings,
      totalRevenueCfa,
      occupancyRate,
      byCommune,
      recentTrends,
    };
  }

  async exportData(user: any, filters: { commune?: string; status?: string; format?: 'csv' | 'json' }) {
    const bookingRepo = this.dataSource.getRepository(Booking);
    const propertyRepo = this.dataSource.getRepository(Property);

    const propertyQuery = propertyRepo.createQueryBuilder('p');
    this.scopeToUser(propertyQuery, user);
    const properties = await propertyQuery.getMany();
    const propertyIds = properties.map((p) => p.id);

    if (propertyIds.length === 0) {
      return filters.format === 'json' ? [] : '';
    }

    const query = bookingRepo
      .createQueryBuilder('b')
      .leftJoinAndSelect('b.property', 'p')
      .where('b.propertyId IN (:...propertyIds)', { propertyIds })
      .orderBy('b.createdAt', 'DESC')
      .limit(5000);

    if (filters.commune) {
      query.andWhere('LOWER(p.commune) = LOWER(:commune)', { commune: filters.commune });
    }

    if (filters.status) {
      query.andWhere('b.status = :status', { status: filters.status });
    }

    const bookings = await query.getMany();

    if (filters.format === 'json') {
      return bookings.map((b) => ({
        id: b.id,
        property: b.property?.title,
        commune: b.property?.commune,
        checkInDate: b.checkInDate,
        checkOutDate: b.checkOutDate,
        guestsCount: b.guestsCount,
        totalAmountCfa: b.totalAmountCfa,
        status: b.status,
        createdAt: b.createdAt,
      }));
    }

    const headers = [
      'ID',
      'Annonce',
      'Commune',
      'Arrivée',
      'Départ',
      'Voyageurs',
      'Montant (FCFA)',
      'Statut',
      'Date de réservation',
    ];

    const rows = bookings.map((b) => [
      `"${b.id}"`,
      `"${(b.property?.title || '').replace(/"/g, '""')}"`,
      `"${(b.property?.commune || '').replace(/"/g, '""')}"`,
      `"${b.checkInDate}"`,
      `"${b.checkOutDate}"`,
      `"${b.guestsCount}"`,
      `"${b.totalAmountCfa}"`,
      `"${b.status}"`,
      `"${b.createdAt.toISOString()}"`,
    ]);

    const csvContent = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
    return csvContent;
  }
}
