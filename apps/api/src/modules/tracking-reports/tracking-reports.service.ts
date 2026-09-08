import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { DataSource } from 'typeorm';
import { ActivityReport, Booking, Property, User, Organization, Notification } from '../../database/entities';
import { BookingStatus, UserRole, AgencyRole, TRACKING_REPORT_PLAN } from '@alerte-residence/shared';
import { PlanService } from '../../common/services/plan.service';

@Injectable()
export class TrackingReportsService {
  private readonly logger = new Logger(TrackingReportsService.name);

  constructor(
    private dataSource: DataSource,
    private planService: PlanService,
  ) {}

  async listForCurrentUser(user: any) {
    this.assertEligible(user);
    const scopeWhere = user.role === UserRole.AGENCY_STAFF && user.organizationId
      ? { organizationId: user.organizationId }
      : { ownerId: user.id };

    return this.dataSource.getRepository(ActivityReport).find({
      where: scopeWhere,
      order: { generatedAt: 'DESC' },
      take: 26, // ~6 mois d'historique hebdomadaire
    });
  }

  async generateForCurrentUser(user: any) {
    this.assertEligible(user);
    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - 7 * 24 * 3600 * 1000);

    const isAgency = user.role === UserRole.AGENCY_STAFF && user.organizationId;
    return this.generateReport(
      isAgency ? { organizationId: user.organizationId } : { ownerId: user.id },
      periodStart,
      periodEnd,
    );
  }

  /** Génération automatisée hebdomadaire pour tous les comptes Pro Golden actifs. */
  @Cron(CronExpression.EVERY_WEEK)
  async generateWeeklyReportsForAllGoldenAccounts() {
    const periodEnd = new Date();
    const periodStart = new Date(periodEnd.getTime() - 7 * 24 * 3600 * 1000);
    const now = new Date();

    const owners = await this.dataSource.getRepository(User).find({
      where: { role: UserRole.OWNER },
    });
    const eligibleOwners = owners.filter(
      (o) => o.subscriptionPlan === TRACKING_REPORT_PLAN && o.premiumUntil && new Date(o.premiumUntil) > now,
    );

    const organizations = await this.dataSource.getRepository(Organization).find();
    const eligibleOrgs = organizations.filter(
      (o) => o.subscriptionPlan === TRACKING_REPORT_PLAN && o.entitledUntil && new Date(o.entitledUntil) > now,
    );

    this.logger.log(`Génération des rapports de suivi hebdomadaires : ${eligibleOwners.length} propriétaire(s), ${eligibleOrgs.length} agence(s).`);

    for (const owner of eligibleOwners) {
      const report = await this.generateReport({ ownerId: owner.id }, periodStart, periodEnd);
      await this.notify(owner.id, report);
    }

    for (const org of eligibleOrgs) {
      const report = await this.generateReport({ organizationId: org.id }, periodStart, periodEnd);
      const manager = await this.dataSource.getRepository(User).findOne({ where: { organizationId: org.id, agencyRole: AgencyRole.MANAGER } });
      if (manager) {
        await this.notify(manager.id, report);
      }
    }
  }

  private async generateReport(scopeWhere: { ownerId: string } | { organizationId: string }, periodStart: Date, periodEnd: Date) {
    const propertyRepo = this.dataSource.getRepository(Property);
    const bookingRepo = this.dataSource.getRepository(Booking);

    const properties = await propertyRepo.find({ where: scopeWhere as any });
    const propertyIds = properties.map((p) => p.id);

    let totalBookings = 0;
    let totalRevenueCfa = 0;
    let occupancyRate = 0;
    const byProperty: Array<{ propertyId: string; title: string; bookings: number; revenueCfa: number }> = [];

    if (propertyIds.length > 0) {
      const bookings = await bookingRepo
        .createQueryBuilder('b')
        .where('b.propertyId IN (:...propertyIds)', { propertyIds })
        .andWhere('b.createdAt BETWEEN :start AND :end', { start: periodStart, end: periodEnd })
        .getMany();

      totalBookings = bookings.length;
      const revenueBookings = bookings.filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED);
      totalRevenueCfa = revenueBookings.reduce((sum, b) => sum + b.totalAmountCfa, 0);

      const periodNights = Math.max(1, Math.round((periodEnd.getTime() - periodStart.getTime()) / (24 * 3600 * 1000)));
      const bookedNights = revenueBookings.reduce((sum, b) => sum + b.nightsCount, 0);
      occupancyRate = Math.round((bookedNights / (properties.length * periodNights)) * 100);

      for (const property of properties) {
        const propBookings = bookings.filter((b) => b.propertyId === property.id);
        byProperty.push({
          propertyId: property.id,
          title: property.title,
          bookings: propBookings.length,
          revenueCfa: propBookings
            .filter((b) => b.status === BookingStatus.CONFIRMED || b.status === BookingStatus.COMPLETED)
            .reduce((sum, b) => sum + b.totalAmountCfa, 0),
        });
      }
    }

    const reportRepo = this.dataSource.getRepository(ActivityReport);
    return reportRepo.save(
      reportRepo.create({
        ...scopeWhere,
        periodStart: periodStart.toISOString().split('T')[0],
        periodEnd: periodEnd.toISOString().split('T')[0],
        totalBookings,
        totalRevenueCfa,
        occupancyRate,
        byProperty,
      }),
    );
  }

  private async notify(userId: string, report: ActivityReport) {
    await this.dataSource.getRepository(Notification).save(
      this.dataSource.getRepository(Notification).create({
        userId,
        title: 'Votre rapport de suivi hebdomadaire est disponible',
        content: `${report.totalBookings} réservation(s), ${report.totalRevenueCfa.toLocaleString('fr-FR')} FCFA de revenus sur la période du ${report.periodStart} au ${report.periodEnd}.`,
        type: 'info',
        link: '/proprietaire/rapports',
      }),
    );
  }

  private assertEligible(user: any) {
    if (!this.planService.isAtLeast(user, TRACKING_REPORT_PLAN)) {
      throw new BadRequestException(
        'Le rapport de suivi automatisé est disponible à partir de la formule Pro Golden. Passez à cette formule dans Espace Pro.',
      );
    }
  }
}
