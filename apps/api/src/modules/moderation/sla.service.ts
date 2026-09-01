import { Injectable, Logger } from '@nestjs/common';
import { DataSource, LessThan, In } from 'typeorm';
import { Cron, CronExpression } from '@nestjs/schedule';
import { Report, StatusHistory } from '../../database/entities';
import { ReportStatus, ReportSeverity, UserRole } from '@alerte-residence/shared';

@Injectable()
export class SlaService {
  private readonly logger = new Logger(SlaService.name);

  constructor(private dataSource: DataSource) {}

  // Vérification SLA automatique toutes les 30 minutes
  @Cron(CronExpression.EVERY_30_MINUTES)
  async handleSlaCron() {
    this.logger.log('Running automatic SLA check & escalation pass...');
    const result = await this.checkAndEscalateOverdueReports();
    this.logger.log(`SLA Pass completed: ${result.escalatedCount} report(s) escalated.`);
  }

  async checkAndEscalateOverdueReports(): Promise<{
    checkedCount: number;
    escalatedCount: number;
    escalatedReportIds: string[];
  }> {
    const reportRepo = this.dataSource.getRepository(Report);
    const historyRepo = this.dataSource.getRepository(StatusHistory);

    const now = new Date();
    const activeStatuses = [
      ReportStatus.SUBMITTED,
      ReportStatus.TRIAGING,
      ReportStatus.VALIDATED,
      ReportStatus.ASSIGNED,
      ReportStatus.IN_PROGRESS,
    ];

    const overdueReports = await reportRepo.find({
      where: {
        status: In(activeStatuses),
        slaDeadline: LessThan(now),
      },
    });

    const escalatedReportIds: string[] = [];

    for (const report of overdueReports) {
      // Si non encore escaladé ou si un nouveau palier de relance est atteint
      const hoursOverdue = Math.floor((now.getTime() - (report.slaDeadline?.getTime() || now.getTime())) / (1000 * 3600));
      const shouldEscalate = !report.slaEscalated || hoursOverdue >= (report.slaEscalationLevel + 1) * 24;

      if (shouldEscalate) {
        report.slaEscalated = true;
        report.slaEscalationLevel = (report.slaEscalationLevel || 0) + 1;
        report.lastSlaCheckAt = now;

        // Si la sévérité n'est pas encore critique et dépassement répété, augmenter la sévérité
        if (report.severity === ReportSeverity.LOW) {
          report.severity = ReportSeverity.MEDIUM;
        } else if (report.severity === ReportSeverity.MEDIUM && report.slaEscalationLevel >= 2) {
          report.severity = ReportSeverity.HIGH;
        } else if (report.severity === ReportSeverity.HIGH && report.slaEscalationLevel >= 3) {
          report.severity = ReportSeverity.CRITICAL;
        }

        await reportRepo.save(report);

        await historyRepo.save(
          historyRepo.create({
            reportId: report.id,
            fromStatus: report.status,
            toStatus: report.status,
            actorName: 'Système SLA Automatique',
            actorRole: UserRole.ADMIN,
            comment: `[ESCALADE SLA NIVEAU ${report.slaEscalationLevel}] Délai de traitement dépassé depuis ${hoursOverdue}h. Priorité et sévérité réajustées.`,
          }),
        );

        escalatedReportIds.push(report.id);
      }
    }

    return {
      checkedCount: overdueReports.length,
      escalatedCount: escalatedReportIds.length,
      escalatedReportIds,
    };
  }
}
