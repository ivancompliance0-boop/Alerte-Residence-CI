import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User, Property, Booking, Subscription, Payment } from '../../database/entities';
import { PropertyStatus, BookingStatus, SubscriptionStatus, PaymentStatus } from '@alerte-residence/shared';

@Injectable()
export class MetricsService {
  constructor(private dataSource: DataSource) {}

  async getProductMetrics() {
    const userRepo = this.dataSource.getRepository(User);
    const propertyRepo = this.dataSource.getRepository(Property);
    const bookingRepo = this.dataSource.getRepository(Booking);
    const subRepo = this.dataSource.getRepository(Subscription);
    const payRepo = this.dataSource.getRepository(Payment);

    const totalUsers = await userRepo.count();
    const totalProperties = await propertyRepo.count();
    const publishedProperties = await propertyRepo.count({ where: { status: PropertyStatus.PUBLISHED } });

    const totalBookings = await bookingRepo.count();
    const confirmedBookings = await bookingRepo.count({ where: { status: BookingStatus.CONFIRMED } });
    const completedBookings = await bookingRepo.count({ where: { status: BookingStatus.COMPLETED } });

    // Un renouvellement ouvre un nouvel abonnement sans clore le précédent :
    // on compte les titulaires d'une formule en cours, pas les lignes.
    const activeRow = await subRepo
      .createQueryBuilder('s')
      .select('COUNT(DISTINCT COALESCE(s.organizationId, s.userId))', 'count')
      .where('s.status = :status', { status: SubscriptionStatus.ACTIVE })
      .andWhere('s.endsAt > :now', { now: new Date() })
      .getRawOne<{ count: string }>();
    const activeSubscriptions = parseInt(activeRow?.count ?? '0', 10);

    const totalRevenueResult = await payRepo
      .createQueryBuilder('p')
      .select('SUM(p.amountCfa)', 'total')
      .where('p.status = :status', { status: PaymentStatus.SUCCESS })
      .getRawOne();

    const publicationRate = totalProperties > 0 ? Math.round((publishedProperties / totalProperties) * 100) : 0;
    const conversionRate = totalBookings > 0 ? Math.round(((confirmedBookings + completedBookings) / totalBookings) * 100) : 0;

    return {
      totalUsers,
      totalProperties,
      publishedProperties,
      publicationRatePercent: publicationRate,
      totalBookings,
      confirmedBookings,
      completedBookings,
      conversionRatePercent: conversionRate,
      activeSubscriptions,
      totalRevenueCfa: parseInt(totalRevenueResult?.total || '0', 10),
      generatedAt: new Date().toISOString(),
    };
  }
}
