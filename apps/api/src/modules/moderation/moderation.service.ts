import { Injectable, NotFoundException, BadRequestException, ForbiddenException } from '@nestjs/common';
import { DataSource } from 'typeorm';
import { Report, StatusHistory, Notification, User, Organization } from '../../database/entities';
import {
  UpdateReportStatusDto,
  ReportStatus,
  UserRole,
  isValidStatusTransition,
  REPORT_STATUS_LABELS,
} from '@alerte-residence/shared';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ModerationService {
  constructor(
    private dataSource: DataSource,
    private auditService: AuditService,
  ) {}

  async updateStatus(reportId: string, dto: UpdateReportStatusDto, user: any, ipAddress?: string) {
    const reportRepo = this.dataSource.getRepository(Report);
    const historyRepo = this.dataSource.getRepository(StatusHistory);
    const notifRepo = this.dataSource.getRepository(Notification);

    const report = await reportRepo.findOne({
      where: { id: reportId },
      relations: ['user', 'assignedOrganization'],
    });

    if (!report) {
      throw new NotFoundException('Signalement introuvable.');
    }

    // Vérifier les droits d'accès si membre d'organisation
    if (user.role === UserRole.ORG_MEMBER) {
      if (report.assignedOrganizationId && report.assignedOrganizationId !== user.organizationId) {
        throw new ForbiddenException('Ce signalement est affecté à une autre organisation.');
      }
    }

    // Valider la transition d'état
    const transitionCheck = isValidStatusTransition(report.status, dto.status, user.role);
    if (!transitionCheck.valid) {
      throw new BadRequestException(transitionCheck.reason);
    }

    const previousStatus = report.status;
    report.status = dto.status;

    if (dto.severity) {
      report.severity = dto.severity;
    }

    if (dto.rejectionReason) {
      report.rejectionReason = dto.rejectionReason;
    }

    if (dto.resolutionNotes) {
      report.resolutionNotes = dto.resolutionNotes;
    }

    if (dto.assignedOrganizationId) {
      report.assignedOrganizationId = dto.assignedOrganizationId;
    }

    if (dto.assignedUserId) {
      report.assignedUserId = dto.assignedUserId;
    }

    if (dto.status === ReportStatus.RESOLVED && !report.resolvedAt) {
      report.resolvedAt = new Date();
    }

    if (dto.status === ReportStatus.CLOSED && !report.closedAt) {
      report.closedAt = new Date();
    }

    const savedReport = await reportRepo.save(report);

    // Historique
    await historyRepo.save(
      historyRepo.create({
        reportId: savedReport.id,
        fromStatus: previousStatus,
        toStatus: dto.status,
        actorId: user.id,
        actorName: user.fullName || 'Modérateur / Gestionnaire',
        actorRole: user.role,
        comment: dto.comment || dto.resolutionNotes || dto.rejectionReason || `Statut passé à "${REPORT_STATUS_LABELS[dto.status]}"`,
      }),
    );

    // Notification au citoyen s'il est inscrit
    if (report.userId) {
      const statusLabel = REPORT_STATUS_LABELS[dto.status];
      await notifRepo.save(
        notifRepo.create({
          userId: report.userId,
          title: `Mise à jour : ${savedReport.title}`,
          content: `Votre signalement est désormais au statut : "${statusLabel}". ${dto.comment || dto.resolutionNotes || ''}`,
          type: dto.status === ReportStatus.RESOLVED ? 'success' : 'info',
          link: `/signalement/${savedReport.id}`,
        }),
      );
    }

    await this.auditService.log({
      action: 'REPORT_STATUS_UPDATED',
      entityName: 'Report',
      entityId: savedReport.id,
      userId: user.id,
      userRole: user.role,
      ipAddress,
      details: {
        fromStatus: previousStatus,
        toStatus: dto.status,
        assignedOrg: dto.assignedOrganizationId,
      },
    });

    return savedReport;
  }

  async markAsDuplicate(reportId: string, masterReportId: string, user: any, ipAddress?: string) {
    const reportRepo = this.dataSource.getRepository(Report);
    const historyRepo = this.dataSource.getRepository(StatusHistory);

    const duplicateReport = await reportRepo.findOne({ where: { id: reportId } });
    const masterReport = await reportRepo.findOne({ where: { id: masterReportId } });

    if (!duplicateReport || !masterReport) {
      throw new NotFoundException('Signalement source ou principal introuvable.');
    }

    duplicateReport.suspectedDuplicate = true;
    duplicateReport.duplicateOfReportId = masterReport.id;
    duplicateReport.status = ReportStatus.REJECTED;
    duplicateReport.rejectionReason = `Signalement identifié comme doublon du cas #${masterReport.id.slice(0, 8)} (${masterReport.title}).`;

    await reportRepo.save(duplicateReport);

    await historyRepo.save(
      historyRepo.create({
        reportId: duplicateReport.id,
        fromStatus: duplicateReport.status,
        toStatus: ReportStatus.REJECTED,
        actorId: user.id,
        actorName: user.fullName,
        actorRole: user.role,
        comment: `Clôturé pour cause de doublon avec le signalement #${masterReport.id.slice(0, 8)}.`,
      }),
    );

    await this.auditService.log({
      action: 'REPORT_MARKED_DUPLICATE',
      entityName: 'Report',
      entityId: duplicateReport.id,
      userId: user.id,
      ipAddress,
      details: { masterReportId: masterReport.id },
    });

    return duplicateReport;
  }
}
