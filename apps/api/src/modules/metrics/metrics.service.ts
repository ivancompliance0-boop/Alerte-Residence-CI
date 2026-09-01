import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { User, Report, Subscription, Payment } from '../../database/entities';
import { ReportStatus, SubscriptionStatus, PaymentStatus } from '@alerte-residence/shared';

@Injectable()
export class MetricsService {
  constructor(private dataSource: DataSource) {}

  async getProductMetrics() {
    const userRepo = this.dataSource.getRepository(User);
    const reportRepo = this.dataSource.getRepository(Report);
    const subRepo = this.dataSource.getRepository(Subscription);
    const payRepo = this.dataSource.getRepository(Payment);

    const totalUsers = await userRepo.count();
    const totalReports = await reportRepo.count();
    const validatedReports = await reportRepo.count({
      where: [
        { status: ReportStatus.VALIDATED },
        { status: ReportStatus.ASSIGNED },
        { status: ReportStatus.IN_PROGRESS },
        { status: ReportStatus.RESOLVED },
        { status: ReportStatus.CLOSED },
      ],
    });
    const resolvedReports = await reportRepo.count({
      where: [{ status: ReportStatus.RESOLVED }, { status: ReportStatus.CLOSED }],
    });

    const activeSubscriptions = await subRepo.count({
      where: { status: SubscriptionStatus.ACTIVE },
    });

    const totalRevenueResult = await payRepo
      .createQueryBuilder('p')
      .select('SUM(p.amountCfa)', 'total')
      .where('p.status = :status', { status: PaymentStatus.SUCCESS })
      .getRawOne();

    const offlineCreatedReports = await reportRepo.count({
      where: { clientId: undefined },
    });

    const validationRate = totalReports > 0 ? Math.round((validatedReports / totalReports) * 100) : 0;
    const resolutionRate = validatedReports > 0 ? Math.round((resolvedReports / validatedReports) * 100) : 0;

    return {
      totalUsers,
      totalReports,
      validatedReports,
      validationRatePercent: validationRate,
      resolvedReports,
      resolutionRatePercent: resolutionRate,
      activeSubscriptions,
      totalRevenueCfa: parseInt(totalRevenueResult?.total || '0', 10),
      generatedAt: new Date().toISOString(),
    };
  }
}
