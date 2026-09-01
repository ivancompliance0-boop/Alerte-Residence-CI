import { Injectable } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Report } from '../../database/entities';
import { ReportStatus, UserRole, DashboardSummary } from '@alerte-residence/shared';

@Injectable()
export class DashboardsService {
  constructor(private dataSource: DataSource) {}

  async getSummary(user: any, filters: { commune?: string; category?: string; organizationId?: string }): Promise<DashboardSummary> {
    const reportRepo = this.dataSource.getRepository(Report);

    const query = reportRepo.createQueryBuilder('r');

    // Cloisonnement par organisation si membre d'organisation
    if (user.role === UserRole.ORG_MEMBER && user.organizationId) {
      query.andWhere('r.assignedOrganizationId = :orgId', { orgId: user.organizationId });
    } else if (filters.organizationId) {
      query.andWhere('r.assignedOrganizationId = :orgId', { orgId: filters.organizationId });
    }

    if (filters.commune) {
      query.andWhere('LOWER(r.commune) = LOWER(:commune)', { commune: filters.commune });
    }

    if (filters.category) {
      query.andWhere('r.category = :category', { category: filters.category });
    }

    const reports = await query.getMany();

    const totalReports = reports.length;
    let pendingReports = 0;
    let inProgressReports = 0;
    let resolvedReports = 0;
    let rejectedReports = 0;
    let totalResolutionHours = 0;
    let resolvedWithinSlaCount = 0;

    const byCategory: Record<string, number> = {};
    const bySeverity: Record<string, number> = {};
    const byCommune: Record<string, number> = {};

    for (const r of reports) {
      // Statuts
      if ([ReportStatus.SUBMITTED, ReportStatus.TRIAGING, ReportStatus.VALIDATED].includes(r.status)) {
        pendingReports++;
      } else if ([ReportStatus.ASSIGNED, ReportStatus.IN_PROGRESS].includes(r.status)) {
        inProgressReports++;
      } else if ([ReportStatus.RESOLVED, ReportStatus.CLOSED].includes(r.status)) {
        resolvedReports++;

        // Calcul durée de résolution
        const resolvedDate = r.resolvedAt || r.closedAt || r.updatedAt;
        const durationHours = Math.max(0, (resolvedDate.getTime() - r.submittedAt.getTime()) / (1000 * 3600));
        totalResolutionHours += durationHours;

        // Respect SLA
        if (r.slaDeadline && resolvedDate <= r.slaDeadline) {
          resolvedWithinSlaCount++;
        }
      } else if (r.status === ReportStatus.REJECTED) {
        rejectedReports++;
      }

      // Par catégorie
      byCategory[r.category] = (byCategory[r.category] || 0) + 1;

      // Par sévérité
      bySeverity[r.severity] = (bySeverity[r.severity] || 0) + 1;

      // Par commune
      const c = r.commune || 'Autre';
      byCommune[c] = (byCommune[c] || 0) + 1;
    }

    const averageResolutionTimeHours = resolvedReports > 0 ? Math.round((totalResolutionHours / resolvedReports) * 10) / 10 : 0;
    const slaComplianceRate = resolvedReports > 0 ? Math.round((resolvedWithinSlaCount / resolvedReports) * 100) : 100;

    // Tendances sur les 7 derniers jours
    const recentTrends: { date: string; submitted: number; resolved: number }[] = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const dateStr = d.toISOString().split('T')[0];

      const submittedCount = reports.filter((r) => r.submittedAt.toISOString().startsWith(dateStr)).length;
      const resolvedCount = reports.filter((r) => (r.resolvedAt && r.resolvedAt.toISOString().startsWith(dateStr))).length;

      recentTrends.push({
        date: dateStr,
        submitted: submittedCount,
        resolved: resolvedCount,
      });
    }

    return {
      totalReports,
      pendingReports,
      inProgressReports,
      resolvedReports,
      rejectedReports,
      averageResolutionTimeHours,
      slaComplianceRate,
      byCategory,
      bySeverity,
      byCommune,
      recentTrends,
    };
  }

  async exportData(user: any, filters: { commune?: string; category?: string; status?: string; format?: 'csv' | 'json' }) {
    const reportRepo = this.dataSource.getRepository(Report);
    const query = reportRepo
      .createQueryBuilder('r')
      .leftJoinAndSelect('r.assignedOrganization', 'org')
      .orderBy('r.submittedAt', 'DESC')
      .limit(5000); // Utiliser .limit() pour éviter le bug SELECT DISTINCT de TypeORM

    if (user.role === UserRole.ORG_MEMBER && user.organizationId) {
      query.andWhere('r.assignedOrganizationId = :orgId', { orgId: user.organizationId });
    }

    if (filters.commune) {
      query.andWhere('LOWER(r.commune) = LOWER(:commune)', { commune: filters.commune });
    }

    if (filters.category) {
      query.andWhere('r.category = :category', { category: filters.category });
    }

    if (filters.status) {
      query.andWhere('r.status = :status', { status: filters.status });
    }

    const reports = await query.getMany();

    if (filters.format === 'json') {
      return reports.map((r) => ({
        id: r.id,
        title: r.title,
        description: r.description,
        category: r.category,
        severity: r.severity,
        status: r.status,
        commune: r.commune,
        residenceName: r.residenceName,
        addressDetails: r.addressDetails,
        assignedOrganization: r.assignedOrganization?.name || 'Non assigné',
        submittedAt: r.submittedAt,
        resolvedAt: r.resolvedAt,
      }));
    }

    // Export CSV
    const headers = [
      'ID',
      'Titre',
      'Catégorie',
      'Gravité',
      'Statut',
      'Commune',
      'Résidence',
      'Organisation Assignée',
      'Date Dépôt',
      'Date Résolution',
    ];

    const rows = reports.map((r) => [
      `"${r.id}"`,
      `"${(r.title || '').replace(/"/g, '""')}"`,
      `"${r.category}"`,
      `"${r.severity}"`,
      `"${r.status}"`,
      `"${(r.commune || '').replace(/"/g, '""')}"`,
      `"${(r.residenceName || '').replace(/"/g, '""')}"`,
      `"${(r.assignedOrganization?.name || '').replace(/"/g, '""')}"`,
      `"${r.submittedAt ? r.submittedAt.toISOString() : ''}"`,
      `"${r.resolvedAt ? r.resolvedAt.toISOString() : ''}"`,
    ]);

    const csvContent = [headers.join(';'), ...rows.map((row) => row.join(';'))].join('\n');
    return csvContent;
  }
}
